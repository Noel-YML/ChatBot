// Type definitions for the chatbot visual
export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

export interface DataContext {
  tableName: string;
  columns: string[];
  sampleData?: Record<string, unknown>[];
  dataDescription: string;
}
