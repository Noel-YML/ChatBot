import powerbi from 'powerbi-visuals-api';
import IVisual = powerbi.extensibility.visual.IVisual;
import VisualConstructorOptions = powerbi.extensibility.visual.VisualConstructorOptions;
import VisualUpdateOptions = powerbi.extensibility.visual.VisualUpdateOptions;
import IVisualHost = powerbi.extensibility.visual.IVisualHost;
import EnumerateVisualObjectInstancesOptions = powerbi.EnumerateVisualObjectInstancesOptions;
import VisualObjectInstance = powerbi.VisualObjectInstance;
import VisualObjectInstanceEnumeration = powerbi.VisualObjectInstanceEnumeration;
import { ChatbotComponent } from '../components/ChatbotComponent';
import { OpenAIService } from '../services/openaiService';
import { ChatbotService } from '../services/chatbotService';
import { DataContext } from '../types/index';
import React from 'react';
import ReactDOM from 'react-dom/client';

export class ChatbotVisual implements IVisual {
  private target: HTMLElement;
  private host: IVisualHost;
  private chatbotService: ChatbotService | null = null;
  private root: ReturnType<typeof ReactDOM.createRoot> | null = null;

  // Track current credentials to detect Format-pane changes
  private currentApiKey = '';
  private currentEndpoint = '';
  private currentDeployment = '';

  constructor(options: VisualConstructorOptions) {
    this.target = options.element;
    this.host = options.host;
    // Render the chat UI immediately — the visual is never blank
    this.renderUI();
    // Create the service shell so update() can inject credentials immediately
    this.chatbotService = new ChatbotService(new OpenAIService('', '', '', this.host.webAccessService));
  }

  // ─── Rendering ───────────────────────────────────────────────────────────

  private renderUI(): void {
    // handleSendMessage reads this.chatbotService at call-time, so it always
    // uses the latest service instance regardless of when async init finishes.
    const handleSendMessage = async (message: string): Promise<string> => {
      if (!this.chatbotService) {
        return 'Chatbot is still initializing — please wait a moment and try again.';
      }
      return await this.chatbotService.processMessage(message);
    };

    if (!this.root) {
      this.root = ReactDOM.createRoot(this.target);
    }

    this.root.render(
      React.createElement(ChatbotComponent, { onSendMessage: handleSendMessage })
    );
  }

  // ─── Power BI lifecycle ──────────────────────────────────────────────────


  public update(options: VisualUpdateOptions): void {
    const dataView = options.dataViews?.[0];
    if (!dataView) return;

    // 1. Read OpenAI credentials from the Format Visual pane settings
    const objects = dataView.metadata?.objects;
    const apiKey = (objects?.settings?.apiKey as string) || '';
    const endpoint = (objects?.settings?.endpoint as string) || '';
    const deploymentName = (objects?.settings?.deploymentName as string) || '';

    if (apiKey && endpoint && deploymentName) {
      if (
        apiKey !== this.currentApiKey ||
        endpoint !== this.currentEndpoint ||
        deploymentName !== this.currentDeployment
      ) {
        this.currentApiKey = apiKey;
        this.currentEndpoint = endpoint;
        this.currentDeployment = deploymentName;
        if (this.chatbotService) {
          this.chatbotService.updateOpenAIService(new OpenAIService(apiKey, endpoint, deploymentName, this.host.webAccessService));
        } else {
          this.chatbotService = new ChatbotService(new OpenAIService(apiKey, endpoint, deploymentName, this.host.webAccessService));
        }
      }
    }

    // 2. Load ALL bound Power BI data as the chatbot's data context.
    //    Users add fields from any table via the visual's "Data" field well.
    //    Up to 10000 rows are captured so the AI has full context to answer questions.
    if (dataView.table && this.chatbotService) {
      const columns = dataView.table.columns.map((c) => c.displayName);
      const rows = dataView.table.rows?.slice(0, 10000) || [];
      const sampleData: Record<string, unknown>[] = rows.map((row) =>
        columns.reduce((obj: Record<string, unknown>, col, i) => {
          obj[col] = row[i];
          return obj;
        }, {})
      );
      const context: DataContext = {
        tableName: 'Power BI Report Data',
        columns,
        sampleData,
        dataDescription: `Power BI data with ${columns.length} column(s): ${columns.join(', ')}. Contains ${rows.length} row(s).`,
      };
      this.chatbotService.setDataContext([context]);
    }
  }

  public enumerateObjectInstances(
    options: EnumerateVisualObjectInstancesOptions
  ): VisualObjectInstanceEnumeration {
    const instances: VisualObjectInstance[] = [];

    if (options.objectName === 'settings') {
      instances.push({
        objectName: 'settings',
        selector: null,
        properties: {
          apiKey: this.currentApiKey,
          endpoint: this.currentEndpoint,
          deploymentName: this.currentDeployment,
        },
      });
    }

    return instances;
  }

  public destroy(): void {
    this.chatbotService?.clearHistory();
    if (this.root) {
      this.root.unmount();
    }
  }
}