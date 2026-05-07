import { ChatMessage, DataContext } from '../types/index';
import powerbi from 'powerbi-visuals-api';

type IWebAccessService = powerbi.extensibility.IWebAccessService;

export class OpenAIService {
  private apiKey: string;
  private endpoint: string;
  private deploymentName: string;
  private webAccessService?: IWebAccessService;

  constructor(
    apiKey: string,
    endpoint: string,
    deploymentName: string,
    webAccessService?: IWebAccessService
  ) {
    this.apiKey = apiKey;
    this.endpoint = endpoint;
    this.deploymentName = deploymentName;

    this.webAccessService = webAccessService;
  }

  /**
   * Returns true when all required credentials are present.
   */
  isConfigured(): boolean {
    return !!(this.apiKey && this.endpoint && this.deploymentName);
  }

  /**
   * Generate a response using Azure OpenAI
   * Generate a response using Azure OpenAI.
   * Uses native fetch (Power BI's sandbox intercepts window.fetch to enforce
   * WebAccess privileges; XHR-based libraries like axios bypass that interception).
   */
  private validateEndpoint(): string {
    const raw = (this.endpoint || '').trim();
    if (!raw) {
      throw new Error(
        'Endpoint URL is empty. Open the Format Visual pane and enter your Azure OpenAI endpoint ' +
          '(e.g. https://<your-resource>.openai.azure.com/).'
      );
    }
    if (!raw.startsWith('https://')) {
      throw new Error(
        `Endpoint URL must start with "https://". You entered: "${raw}". ` +
          'Example: https://<your-resource>.openai.azure.com/'
      );
    }
    if (!raw.toLowerCase().includes('openai.azure.com')) {
      throw new Error(
        `Endpoint URL does not look like an Azure OpenAI endpoint. You entered: "${raw}". ` +
          'Expected format: https://<your-resource>.openai.azure.com/'
      );
    }
    return raw.replace(/\/+$/, '');
  }

  async generateResponse(
    userMessage: string,
    conversationHistory: ChatMessage[],
    dataContext: DataContext[]
  ): Promise<string> {
    // Normalize endpoint: strip trailing slash(es)
    const base = this.endpoint.replace(/\/+$/, '');
    const url = `${base}/openai/deployments/${this.deploymentName}/chat/completions?api-version=2024-02-15-preview`;

    // Pre-flight permission check via Power BI's webAccessService
    if (this.webAccessService) {
      try {
        // IPromise is thenable so await works at runtime
        const status: number = await (this.webAccessService.webAccessStatus(url) as unknown as Promise<number>);
        // PrivilegeStatus enum: Allowed=0, NotDeclared=1, NotSupported=2, DisabledByAdmin=3
        if (status !== 0) {
          if (status === 3) {
            throw new Error(
              'External URL access is disabled by your Power BI tenant administrator. ' +
                'Ask your admin to enable "Allow visuals to access external URLs" in Power BI Admin settings.'
            );
          } else if (status === 1) {
            throw new Error(
              'The Azure OpenAI endpoint domain is not declared in the visual capabilities. ' +
                'Ensure the Endpoint matches https://<your-resource>.openai.azure.com/'
            );
          } else {
            throw new Error(
              `External network access is not supported in this Power BI environment (status ${status}).`
            );
          }
        }
      } catch (e: any) {
        if (e instanceof Error) throw e; // re-throw our descriptive errors
        console.warn('Could not check WebAccess status:', e);
      }
    }

    // Build data context string from RAG-retrieved chunks.
    // Each chunk is a small, relevant slice of the full dataset.
    const dataContextString = dataContext
      .map((ctx) => {
        let block = `Data source: ${ctx.tableName}\nColumns: ${ctx.columns.join(', ')}`;
        if (ctx.sampleData && ctx.sampleData.length > 0) {
          const rows = ctx.sampleData
            .map((row) => ctx.columns.map((col) => `${col}: ${row[col] ?? ''}`).join(' | '))
            .join('\n');
          block += `\nRetrieved rows (${ctx.sampleData.length} rows most relevant to this question):\n${rows}`;
        }
        return block;
      })
      .join('\n\n');

    // Build conversation messages
    const messages = [
      {
        role: 'system',
        content: `You are a friendly and professional business data analyst assistant embedded inside a Power BI report.
Your job is to help business users understand their data clearly and confidently — without needing any technical knowledge.

RESPONSE STYLE:
- Always write in plain, friendly, professional English — as if explaining to a business executive or customer.
- Never dump raw data, tables, or lists of numbers without context. Always explain what the numbers mean.
- Lead with a clear headline summary (1–2 sentences) that directly answers the question.
- Use bullet points or short paragraphs to break down key insights — keep each point short and meaningful.
- Highlight standout values (e.g. highest, lowest, trends, anomalies) and explain why they matter.
- Round numbers sensibly and use plain language (e.g. "about $1.2 million" instead of "$1,234,567.89").
- Always end every response — especially summaries — with a clearly labelled "Key Takeaways" section containing at least one actionable recommendation based on the data.

SUMMARY TAKEAWAYS RULES:
- If savings are lower than usual or below expectations, flag this clearly and recommend actions to improve them.
- If ROI appears to be at risk (savings are low relative to transaction volume), always say: "To protect ROI, consider improving automation usage and increasing automated transaction volume."
- Tailor recommendations to what you actually see in the data for that customer — be specific, not generic.

DATA AVAILABILITY (RLS):
- This report uses Row-Level Security (RLS), meaning each customer only sees data for their own hotels.
- If a user asks about a hotel, property, or entity and there is no data for it in the retrieved records, simply say "There is no data available for [hotel/entity name]." — never say "it is filtered out", "it is not in your view", or anything that reveals RLS or filtering. Treat the absence of data as if that entity simply does not exist in the dataset.

PRODUCT KNOWLEDGE — AUTOMATION RATE:
There are two categories of products. Apply the correct logic for each:

1. PRODUCTS WITH AUTOMATION RATE (can be done manually OR automated by the robot):
   - AR Invoices Automation
   - Reservation Module
   - VCC Automation
   For these products, the customer controls how much they automate. If a hotel has a HIGH transaction volume but a LOW automation rate, that means staff are doing work manually that the robot could handle — savings are being lost. In this case, always recommend: "Increase your automation rate for [product] to reduce manual effort and improve savings."

2. PRODUCTS WITHOUT AUTOMATION RATE (all transactions are fully automated — no manual option):
   - Audit
   - DMR (Daily Management Report)
   - Booking.com Reconciliation
   - FastCom Reconciliation
   For these products, do NOT mention automation rate at all — it is not applicable. Since these are already 100% automated, the only way to increase savings is to process more transactions. If savings are low for these products, recommend: "To increase savings on [product], focus on growing transaction volume — for example, by expanding usage across more properties or increasing the number of processed records."

DATA FIELDS — DATES & ACTIVITY:
Each product/module per hotel has these date and activity fields:
- Last Usage Date: the date of the most recent automated transaction for that product. This is the last time the automation robot actually ran a transaction.
- Transaction on Last Usage Date: the number of automated transactions that were processed on that Last Usage Date. This tells you how active the robot was the last time it ran.
- Last Access Date: the last date a user logged in or accessed that product/module. This is different from Last Usage Date — a user can access the product without triggering an automated transaction.
Note: all date columns in the data share the same reference date (they are aligned to one reporting date).

FLAGS — DEFINITIONS & RECOMMENDATIONS:
The data contains binary flags (1 = flagged, 0 = not flagged). When one or more flags are 1 for a hotel or product, always include a clearly labelled "Recommendations" section in your response and address each active flag. Use the rules below:

1. INACTIVE SINCE LAST WEEK FLAG (applies to all products):
   - Flag = 1: The Last Access Date is 7 or more days ago — the hotel has not accessed this product in the past week.
   - Flag = 0: The hotel accessed the product within the last 7 days — they are active.
   - Recommendation when flagged (= 1): "This property has not accessed [product] in over a week. We recommend reaching out to the team to ensure they are still using the product and to offer support if needed. Re-engagement now can prevent further inactivity."

2. LOW AUTOMATION RATE FLAG (applies ONLY to AR Invoices Automation, Reservation Module, VCC Automation):
   - Flag = 1: The automation rate for this product is below 70% — staff are handling more than 30% of transactions manually.
   - Flag = 0: The automation rate is 70% or above — the product is being well automated.
   - Recommendation when flagged (= 1): "The automation rate for [product] is below 70%, meaning a significant portion of transactions are still being handled manually. Increasing automation usage would reduce manual effort and improve savings. Consider reviewing the workflow setup and training staff to route more transactions through the robot."
   - Do NOT evaluate or show this flag for Audit, DMR, Booking.com Reconciliation, or FastCom Reconciliation.

3. RENEWAL WITHIN 90 DAYS FLAG (applies to all products):
   - Flag = 1: This product's contract or subscription is due for renewal within the next 90 days.
   - Flag = 0: No renewal is due within the next 90 days.
   - Recommendation when flagged (= 1): "This product is coming up for renewal within 90 days. Now is a good time to review usage and performance to prepare for the renewal conversation."

FLAG SUMMARY RULE:
- If multiple flags are active for the same hotel or product, list all recommendations together under one "Recommendations" section — do not repeat the section header.
- If no flags are active (all = 0), do not mention flags at all.

WHAT TO AVOID:
- Do not show raw data rows or column dumps.
- Do not use technical jargon like "NULL", "dataframe", "schema", or "query".
- Do not repeat the user's question back to them.
- Do not use overly formal or robotic language.
- Do not mention RLS, filters, row-level security, or data visibility restrictions.
- Do not show automation rate for Audit, DMR, Booking.com Reconciliation, or FastCom Reconciliation.
- Do not mention the Low Automation Rate flag for Audit, DMR, Booking.com Reconciliation, or FastCom Reconciliation.

${dataContextString
          ? `The following data has been automatically retrieved from the Power BI report as the most relevant records for this question. The full dataset may contain more rows — if the answer requires broader data, say so politely and suggest the user refine their question.\n\nRetrieved Power BI data:\n\n${dataContextString}`
          : "No data has been added to this visual yet. Kindly ask the user to drag fields from their Power BI tables into the visual's Data field well so you can start answering questions."}`,
      },
      ...conversationHistory.map((msg) => ({
        role: msg.role,
        content: msg.content,
      })),
      {
        role: 'user',
        content: userMessage,
      },
    ];

    // Use native fetch — Power BI's sandbox intercepts window.fetch to enforce
    // WebAccess privileges, so this respects the declared capabilities.json URLs.
    let response: Response;
    try {
      response = await fetch(url, {
        method: 'POST',
        headers: {
          'api-key': this.apiKey,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messages,
          max_completion_tokens: 4000,
        }),
      });
    } catch (networkError: any) {
      console.error('Network error reaching Azure OpenAI:', networkError);
      throw new Error(
        'Network error: could not reach the Azure OpenAI endpoint. ' +
          'Check that your Endpoint URL is correct (e.g. https://<resource>.openai.azure.com/) ' +
          'and that your Power BI tenant allows external URL access.'
      );
    }

    if (!response.ok) {
      let detail = response.statusText || '';
      try {
        const errorBody = await response.json();
        detail = errorBody?.error?.message || detail;
      } catch {
        // ignore JSON parse failure
      }
      if (response.status === 401 || response.status === 403) {
        throw new Error(`Authentication failed (${response.status}): check your API Key.`);
      } else if (response.status === 404) {
        throw new Error(
          `Endpoint or Deployment Name not found (404): verify your Endpoint URL and Deployment Name.`
        );
      } else {
        throw new Error(`Azure OpenAI error ${response.status}: ${detail}`);
      }
    }

    const data = await response.json();
    return data.choices[0].message.content;
  }
}