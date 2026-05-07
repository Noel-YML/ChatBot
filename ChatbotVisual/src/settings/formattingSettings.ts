import { formattingSettings } from 'powerbi-visuals-utils-formattingmodel';

import TextInput = formattingSettings.TextInput;
import SimpleCard = formattingSettings.SimpleCard;
import Model = formattingSettings.Model;

export class ChatbotSettingsCard extends SimpleCard {
  name: string = 'settings';
  displayName: string = 'Chatbot Settings';

  apiKey = new TextInput({
    name: 'apiKey',
    displayName: 'API Key',
    value: '',
    placeholder: 'Enter Azure OpenAI API Key',
  });

  endpoint = new TextInput({
    name: 'endpoint',
    displayName: 'Endpoint',
    value: '',
    placeholder: 'https://your-resource.openai.azure.com/',
  });

  deploymentName = new TextInput({
    name: 'deploymentName',
    displayName: 'Deployment Name',
    value: '',
    placeholder: 'e.g. gpt-4o',
  });

  slices = [this.apiKey, this.endpoint, this.deploymentName];
}

export class ChatbotFormattingSettings extends Model {
  chatbotSettings = new ChatbotSettingsCard();
  cards = [this.chatbotSettings];
}
