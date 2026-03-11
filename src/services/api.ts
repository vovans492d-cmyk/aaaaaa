import axios from 'axios';
import type { AssistantConfig, Conversation, ConversationSummary, FileEntry, FileUploadResult, Message, PersonaId, ProviderId } from '../types';

const api = axios.create({
  baseURL: '/api',
});

const getDownloadFilename = (contentDisposition?: string) => {
  if (!contentDisposition) {
    return null;
  }

  const utf8Match = contentDisposition.match(/filename\*=UTF-8''([^;]+)/i);
  if (utf8Match?.[1]) {
    return decodeURIComponent(utf8Match[1]);
  }

  const plainMatch = contentDisposition.match(/filename="?([^";]+)"?/i);
  return plainMatch?.[1] ?? null;
};

export const fileApi = {
  list: (path = '') => api.get<FileEntry[]>('/files', { params: { path } }).then((res) => res.data),
  read: (path: string) => api.get<string>('/files/read', { params: { path } }).then((res) => res.data),
  save: (path: string, content: string) => api.post('/files/save', { path, content }),
  delete: (path: string) => api.delete('/files', { params: { path } }),
  upload: (files: File[], options?: { basePath?: string; relativePaths?: string[] }) => {
    const formData = new FormData();
    if (options?.basePath) {
      formData.append('basePath', options.basePath);
    }

    files.forEach((file, index) => {
      formData.append('files', file, file.name);
      formData.append('relativePaths', options?.relativePaths?.[index] || file.name);
    });

    return api.post<FileUploadResult>('/files/upload', formData).then((res) => res.data);
  },
  download: (path = '') => api.get<Blob>('/files/download', {
    params: { path },
    responseType: 'blob',
  }).then((res) => ({
    blob: res.data,
    filename: getDownloadFilename(res.headers['content-disposition']) || (path.split('/').pop() || 'ai-sentinel-files.zip'),
  })),
};

export const configApi = {
  get: () => api.get<AssistantConfig>('/config').then((res) => res.data),
  save: (config: AssistantConfig) => api.post<AssistantConfig>('/config', config).then((res) => res.data),
};

export const conversationApi = {
  list: () => api.get<ConversationSummary[]>('/conversations').then((res) => res.data),
  get: (id: string) => api.get<Conversation>(`/conversations/${id}`).then((res) => res.data),
  save: (payload: { id: string; title: string; messages: Message[] }) =>
    api.post<ConversationSummary>('/conversations', payload).then((res) => res.data),
  delete: (id: string) => api.delete(`/conversations/${id}`),
};

export const chatApi = {
  sendMessage: (
    provider: ProviderId,
    model: string,
    messages: Message[],
    persona: PersonaId,
    conversationId: string,
    conversationTitle: string,
    signal?: AbortSignal,
  ) =>
    api
      .post<{ response: string; fileContextInjected: string | null; conversationId: string | null }>(
        '/chat',
        { provider, model, messages, persona, conversationId, conversationTitle },
        { signal },
      )
      .then((res) => res.data),
};
