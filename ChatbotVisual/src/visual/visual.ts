import powerbi from 'powerbi-visuals-api';
import { ChatbotComponent } from '../components/ChatbotComponent';
import { FabricLakehouseService } from '../services/lakehouseService';
import { OpenAIService } from '../services/openaiService';
import { ChatbotService } from '../services/chatbotService';
import React from 'react';
import ReactDOM from 'react-dom/client';

type IVisualHost = powerbi.extensibility.visual.IVisualHost;

export class ChatbotVisual implements powerbi.extensibility.visual.IVisual {
  private target: HTMLElement;
  private host: IVisualHost;
  private chatbotService: ChatbotService | null = null;
  private isInitialized = false;
  private root: any = null;

  constructor(options: powerbi.extensibility.visual.VisualConstructorOptions) {
    this.target = options.element;
    this.host = options.host;
    this.initializeVisual();
  }

  private async initializeVisual(): Promise<void> {
    try {
      // Get configuration from environment or Power BI settings
      const openaiApiKey = (window as any).AZURE_OPENAI_API_KEY || '';
      const openaiEndpoint = (window as any).AZURE_OPENAI_ENDPOINT || '';
      const deploymentName = (window as any).AZURE_OPENAI_DEPLOYMENT_NAME || '';

      // Get Fabric lakehouse connection info
      const workspaceId = (window as any).FABRIC_WORKSPACE_ID || '';
      const lakehouseId = (window as any).FABRIC_LAKEHOUSE_ID || '';
      
      // Get token from host
      let accessToken = '';
      try {
        const token = await (this.host as any).acquireAADToken?.();
        accessToken = typeof token === 'string' ? token : '';
      } catch (e) {
        console.warn('Could not acquire AAD token:', e);
        accessToken = (window as any).ACCESS_TOKEN || '';
      }

      // Initialize services
      const lakehouseService = new FabricLakehouseService({
        workspaceId,
        lakehouseId,
        accessToken,
      });

      const openaiService = new OpenAIService(openaiApiKey, openaiEndpoint, deploymentName);

      this.chatbotService = new ChatbotService(lakehouseService, openaiService);

      // Initialize chatbot (load data context)
      await this.chatbotService.initialize();
      this.isInitialized = true;

      this.render();
    } catch (error) {
      console.error('Error initializing visual:', error);
      const div = document.createElement('div');
      div.style.padding = '20px';
      div.style.color = 'red';
      div.textContent = 'Error initializing chatbot. Please check configuration.';
      this.target.appendChild(div);
    }
  }

  private render(): void {
    if (!this.chatbotService || !this.isInitialized) {
      const div = document.createElement('div');
      div.style.padding = '20px';
      div.textContent = 'Initializing chatbot...';
      this.target.appendChild(div);
      return;
    }

    const handleSendMessage = async (message: string): Promise<string> => {
      if (this.chatbotService) {
        return await this.chatbotService.processMessage(message);
      }
      throw new Error('Chatbot service not initialized');
    };

    if (!this.root) {
      this.root = ReactDOM.createRoot(this.target);
    }
    
    this.root.render(
      React.createElement(ChatbotComponent, {
        onSendMessage: handleSendMessage,
      })
    );
  }

  public update(options: powerbi.extensibility.visual.VisualUpdateOptions): void {
    // Handle data updates if needed
    console.log('Visual update called');
  }

  public destroy(): void {
    // Clean up resources
    this.chatbotService?.clearHistory();
    if (this.root) {
      this.root.unmount();
    }
  }
}

