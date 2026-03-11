export type ProviderId = 'gemini' | 'deepseek' | 'groq' | 'openrouter';
export type PersonaId = 'helper' | 'coder' | 'analyst';

export interface Message {
  role: 'user' | 'assistant';
  content: string;
}

export interface FileEntry {
  name: string;
  isDirectory: boolean;
  path: string;
}

export interface FileUploadResult {
  uploadedCount: number;
  extractedArchives: string[];
  savedPaths: string[];
  message: string;
}

export interface ProviderModel {
  id: string;
  label: string;
  free?: boolean;
  description?: string;
}

export interface AssistantConfig {
  GEMINI_API_KEY: string;
  DEEPSEEK_API_KEY: string;
  GROQ_API_KEY: string;
  OPENROUTER_API_KEY: string;
  assistantName: string;
  systemPrompt: string;
  temperature: number;
  topP: number;
  maxTokens: number;
  autoReadFiles: boolean;
  autoSaveChats: boolean;
  defaultProvider: ProviderId;
  defaultModel: string;
  defaultPersona: PersonaId;
  language: string;
  responseStyle: string;
  reasoningMode: string;
  askClarifyingQuestions: boolean;
  preferCodeResponses: boolean;
}

export interface ProviderOption {
  id: ProviderId;
  label: string;
  apiKeyField: keyof AssistantConfig;
  freeTier?: boolean;
  models: ProviderModel[];
}

export interface ConversationSummary {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  messageCount: number;
}

export interface Conversation extends ConversationSummary {
  messages: Message[];
}
