import powerbi from 'powerbi-visuals-api';
import IVisual = powerbi.extensibility.visual.IVisual;
import VisualConstructorOptions = powerbi.extensibility.visual.VisualConstructorOptions;
import VisualUpdateOptions = powerbi.extensibility.visual.VisualUpdateOptions;

export class ChatbotVisual implements IVisual {
  private target: HTMLElement;

  constructor(options: VisualConstructorOptions) {
    this.target = options.element;

    const wrapper = document.createElement('div');
    wrapper.style.padding = '20px';
    wrapper.style.fontFamily = 'sans-serif';

    const heading = document.createElement('h3');
    heading.textContent = 'Fabric Data Chatbot';
    wrapper.appendChild(heading);

    const chatBox = document.createElement('div');
    chatBox.style.border = '1px solid #ccc';
    chatBox.style.padding = '10px';
    chatBox.style.height = '300px';
    chatBox.style.overflowY = 'auto';
    chatBox.style.marginBottom = '10px';

    const hint = document.createElement('div');
    hint.style.color = '#666';
    hint.style.fontSize = '12px';
    hint.textContent = 'Chat initialized. Ask questions about your Fabric lakehouse data...';
    chatBox.appendChild(hint);
    wrapper.appendChild(chatBox);

    const textarea = document.createElement('textarea');
    textarea.style.width = '100%';
    textarea.style.height = '60px';
    textarea.style.padding = '8px';
    textarea.style.border = '1px solid #ccc';
    textarea.style.fontFamily = 'sans-serif';
    textarea.placeholder = 'Ask me something about your data...';
    wrapper.appendChild(textarea);

    const button = document.createElement('button');
    button.style.width = '100%';
    button.style.padding = '8px';
    button.style.background = '#0078d4';
    button.style.color = 'white';
    button.style.border = 'none';
    button.style.cursor = 'pointer';
    button.style.fontWeight = 'bold';
    button.textContent = 'Send';
    wrapper.appendChild(button);

    this.target.appendChild(wrapper);
  }

  public update(_options: VisualUpdateOptions): void {
    // Handle update
  }

  public destroy(): void {
    // Cleanup
  }
}
