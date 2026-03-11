import type { AssistantConfig, PersonaId, ProviderId, ProviderOption } from './types';

export const PERSONA_OPTIONS: Array<{ id: PersonaId; label: string }> = [
  { id: 'helper', label: 'Помощник' },
  { id: 'coder', label: 'Кодер' },
  { id: 'analyst', label: 'Аналитик' },
];

export const PROVIDERS: ProviderOption[] = [
  {
    id: 'gemini',
    label: 'Google Gemini',
    apiKeyField: 'GEMINI_API_KEY',
    freeTier: true,
    models: [
      { id: 'gemini-1.5-flash', label: 'Gemini 1.5 Flash', free: true },
      { id: 'gemini-1.5-pro', label: 'Gemini 1.5 Pro' },
      { id: 'gemini-2.0-flash-exp', label: 'Gemini 2.0 Flash Experimental' },
    ],
  },
  {
    id: 'deepseek',
    label: 'DeepSeek',
    apiKeyField: 'DEEPSEEK_API_KEY',
    freeTier: false,
    models: [
      { id: 'deepseek-chat', label: 'DeepSeek Chat' },
      { id: 'deepseek-reasoner', label: 'DeepSeek Reasoner' },
    ],
  },
  {
    id: 'groq',
    label: 'Groq',
    apiKeyField: 'GROQ_API_KEY',
    freeTier: true,
    models: [
      { id: 'llama-3.1-8b-instant', label: 'Llama 3.1 8B Instant', free: true },
      { id: 'llama-3.3-70b-versatile', label: 'Llama 3.3 70B Versatile', free: true },
      { id: 'mixtral-8x7b-32768', label: 'Mixtral 8x7B', free: true },
    ],
  },
  {
    id: 'openrouter',
    label: 'OpenRouter',
    apiKeyField: 'OPENROUTER_API_KEY',
    freeTier: true,
    models: [
      { id: 'meta-llama/llama-3.1-8b-instruct:free', label: 'Llama 3.1 8B Instruct (Free)', free: true },
      { id: 'google/gemma-2-9b-it:free', label: 'Gemma 2 9B IT (Free)', free: true },
      { id: 'mistralai/mistral-7b-instruct:free', label: 'Mistral 7B Instruct (Free)', free: true },
      { id: 'qwen/qwen-2.5-7b-instruct:free', label: 'Qwen 2.5 7B Instruct (Free)', free: true },
    ],
  },
];

export const DEFAULT_CONFIG: AssistantConfig = {
  GEMINI_API_KEY: '',
  DEEPSEEK_API_KEY: '',
  GROQ_API_KEY: '',
  OPENROUTER_API_KEY: '',
  assistantName: 'Sentinel',
  systemPrompt: 'Be practical, accurate, and concise. When code is requested, return clear production-ready code with short explanations.',
  temperature: 0.7,
  topP: 0.95,
  maxTokens: 2048,
  autoReadFiles: true,
  autoSaveChats: true,
  defaultProvider: 'gemini',
  defaultModel: 'gemini-1.5-flash',
  defaultPersona: 'helper',
  language: 'Русский',
  responseStyle: 'balanced',
  reasoningMode: 'balanced',
  askClarifyingQuestions: true,
  preferCodeResponses: true,
};

export const getProvider = (providerId: ProviderId) => {
  return PROVIDERS.find((provider) => provider.id === providerId) ?? PROVIDERS[0];
};

export const getDefaultModel = (providerId: ProviderId, fallbackModel?: string) => {
  const provider = getProvider(providerId);
  if (fallbackModel && provider.models.some((model) => model.id === fallbackModel)) {
    return fallbackModel;
  }

  return provider.models[0]?.id ?? DEFAULT_CONFIG.defaultModel;
};