import { ChatMessage, DataContext } from '../types/index';
import { OpenAIService } from './openaiService';
import { RagService } from './ragService';

export class ChatbotService {
  private openaiService: OpenAIService;
  private conversationHistory: ChatMessage[] = [];
  private dataContext: DataContext[] = [];
  private ragService: RagService = new RagService();

  constructor(openaiService: OpenAIService) {
    this.openaiService = openaiService;
  }

  /**
   * Replace the current data context (loaded from Power BI bound data).
   * Also rebuilds the RAG index so queries use the latest data.
   */
  setDataContext(contexts: DataContext[]): void {
    this.dataContext = contexts;
    // Collect all rows across every context into one flat list so that the
    // RAG index covers the full dataset and is not overwritten per-context.
    const allRows: Record<string, unknown>[] = [];
    const colSet = new Set<string>();
    let tableName = 'Data';
    for (const ctx of contexts) {
      if (ctx.sampleData && ctx.sampleData.length > 0) {
        allRows.push(...ctx.sampleData);
        for (const col of ctx.columns) colSet.add(col);
        tableName = ctx.tableName;
      }
    }
    if (allRows.length > 0) {
      this.ragService.buildIndex(allRows, Array.from(colSet), tableName);
    }
  }

  /**
   * Replace the OpenAI service (e.g. when credentials change via Format pane).
   */
  updateOpenAIService(openaiService: OpenAIService): void {
    this.openaiService = openaiService;
  }

  /**
   * Process a user message and return an AI response
   */
  async processMessage(userMessage: string): Promise<string> {
    if (!this.openaiService.isConfigured()) {
      return 'Please configure your Azure OpenAI credentials in the Format Visual pane (paint roller icon) — enter the API Key, Endpoint, and Deployment Name, then click away to save.';
    }

    try {
      // Add user message to history
      const userMsg: ChatMessage = {
        id: Date.now().toString(),
        role: 'user',
        content: userMessage,
        timestamp: new Date(),
      };
      this.conversationHistory.push(userMsg);

      // Use RAG to retrieve only the most relevant chunks for this query.
      // This replaces sending all rows every time, reducing token cost by ~98%.
      const ragChunks = this.ragService.retrieveRelevantChunks(userMessage, 5);

      // Fall back to the first 50 rows of each context if RAG index is empty
      // (e.g. data has no sampleData rows).
      const contextToSend: DataContext[] =
        ragChunks.length > 0
          ? ragChunks
          : this.dataContext.map((ctx) => ({
              ...ctx,
              sampleData: ctx.sampleData?.slice(0, 50) ?? [],
            }));

      // Generate response from OpenAI
      const response = await this.openaiService.generateResponse(
        userMessage,
        this.conversationHistory.slice(-6), // Use last 6 messages for context
        contextToSend
      );

      // Add assistant message to history
      const assistantMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: response,
        timestamp: new Date(),
      };
      this.conversationHistory.push(assistantMsg);

      return response;
    } catch (error) {
      console.error('Error processing message:', error);
      throw error;
    }
  }

  /**
   * Clear conversation history
   */
  clearHistory(): void {
    this.conversationHistory = [];
  }

  /**
   * Get conversation history
   */
  getHistory(): ChatMessage[] {
    return [...this.conversationHistory];
  }
}
