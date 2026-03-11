import React, { useEffect, useMemo, useRef, useState } from 'react';
import { DEFAULT_CONFIG, PERSONA_OPTIONS, getDefaultModel, getProvider } from './constants';
import { chatApi, configApi, conversationApi, fileApi } from './services/api';
import type { AssistantConfig, ConversationSummary, FileEntry, Message, PersonaId, ProviderId } from './types';
import DatabasePage from './components/DatabasePage';
import SettingsPage from './components/Settings';

type UiLogLevel = 'info' | 'error';

interface UiLogEntry {
  id: string;
  time: string;
  level: UiLogLevel;
  title: string;
  details: string;
}

const buttonClass = 'px-3 py-1 text-black bg-gray-300 border-2 border-t-white border-l-white border-r-gray-500 border-b-gray-500 active:border-t-gray-500 active:border-l-gray-500 active:border-r-white active:border-b-white disabled:opacity-50';
const inputClass = 'w-full px-2 py-1 bg-white border-2 border-t-gray-500 border-l-gray-500 border-r-white border-b-white focus:outline-none';

const createConversationId = (): string => window.crypto.randomUUID();
const createLogId = (): string => `${Date.now()}-${Math.random().toString(16).slice(2)}`;
const getLogLevelLabel = (level: UiLogLevel) => (level === 'error' ? 'ОШИБКА' : 'ИНФО');
const getRoleLabel = (role: Message['role']) => (role === 'user' ? 'пользователь' : 'ассистент');

const buildConversationTitle = (messages: Message[]) => {
  const firstUserMessage = messages.find((message) => message.role === 'user')?.content.trim();
  if (!firstUserMessage) {
    return 'Новый чат';
  }

  return firstUserMessage.length > 50
    ? `${firstUserMessage.slice(0, 50).trim()}...`
    : firstUserMessage;
};

const downloadTextFile = (filename: string, content: string) => {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
};

const downloadBlobFile = (filename: string, blob: Blob) => {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
};

const formatDate = (dateValue: string) => new Date(dateValue).toLocaleString();

const getErrorMessage = (error: any) => {
  return error?.response?.data?.error || error?.message || 'Неизвестная ошибка.';
};

const getErrorDetails = (error: any) => {
  const parts: string[] = [getErrorMessage(error)];

  if (error?.response?.status) {
    parts.push(`HTTP-статус: ${error.response.status}`);
  }

  if (typeof error?.response?.data === 'string') {
    parts.push(error.response.data);
  } else if (error?.response?.data) {
    try {
      parts.push(JSON.stringify(error.response.data, null, 2));
    } catch {
      parts.push(String(error.response.data));
    }
  } else if (error?.stack) {
    parts.push(String(error.stack));
  }

  return parts.filter(Boolean).join('\n\n');
};

const buildLogExport = (logs: UiLogEntry[]) => {
  return logs
    .map((log) => {
      return [
        `[${getLogLevelLabel(log.level)}] ${log.title}`,
        `Время: ${formatDate(log.time)}`,
        '',
        log.details,
      ].join('\n');
    })
    .join('\n\n------------------------------\n\n');
};

const App: React.FC = () => {
  const [config, setConfig] = useState<AssistantConfig>(DEFAULT_CONFIG);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [provider, setProvider] = useState<ProviderId>(DEFAULT_CONFIG.defaultProvider);
  const [model, setModel] = useState(DEFAULT_CONFIG.defaultModel);
  const [persona, setPersona] = useState<PersonaId>(DEFAULT_CONFIG.defaultPersona);
  const [files, setFiles] = useState<FileEntry[]>([]);
  const [currentPath, setCurrentPath] = useState('');
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [currentConversationId, setCurrentConversationId] = useState<string>(createConversationId());
  const [loading, setLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [logs, setLogs] = useState<UiLogEntry[]>([]);
  const [showDatabasePage, setShowDatabasePage] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showLogs, setShowLogs] = useState(false);
  const [fileContent, setFileContent] = useState<{ name: string; path: string; content: string } | null>(null);
  const [fileSaving, setFileSaving] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const folderInputRef = useRef<HTMLInputElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  const selectedProvider = useMemo(() => getProvider(provider), [provider]);
  const selectedPersonaLabel = useMemo(() => PERSONA_OPTIONS.find((option) => option.id === persona)?.label ?? persona, [persona]);
  const latestErrorLog = useMemo(() => logs.find((log) => log.level === 'error') ?? null, [logs]);

  const appendLog = (level: UiLogLevel, title: string, details: string) => {
    setLogs((prev: UiLogEntry[]) => [
      {
        id: createLogId(),
        time: new Date().toISOString(),
        level,
        title,
        details,
      },
      ...prev,
    ].slice(0, 50));
  };

  useEffect(() => {
    void initialize();
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  useEffect(() => {
    const folderInput = folderInputRef.current;
    if (!folderInput) {
      return;
    }

    folderInput.setAttribute('webkitdirectory', '');
    folderInput.setAttribute('directory', '');
  }, []);

  const initialize = async () => {
    try {
      const [savedConfig, savedConversations] = await Promise.all([configApi.get(), conversationApi.list()]);
      const mergedConfig = { ...DEFAULT_CONFIG, ...savedConfig };
      const normalizedConfig: AssistantConfig = {
        ...mergedConfig,
        language: mergedConfig.language === 'Russian' ? 'Русский' : mergedConfig.language,
      };
      setConfig(normalizedConfig);
      setProvider(normalizedConfig.defaultProvider);
      setModel(getDefaultModel(normalizedConfig.defaultProvider, normalizedConfig.defaultModel));
      setPersona(normalizedConfig.defaultPersona);
      setConversations(savedConversations);

      if (savedConversations.length > 0) {
        const latestConversation = await conversationApi.get(savedConversations[0].id);
        setCurrentConversationId(latestConversation.id);
        setMessages(latestConversation.messages);
      }

      await loadFiles('');
    } catch (error: any) {
      console.error('Initialization error:', error);
      appendLog('error', 'Не удалось загрузить стартовые данные', getErrorDetails(error));
      setStatusMessage('Не удалось загрузить стартовые данные. Открой логи.');
    }
  };

  const refreshConversations = async () => {
    const nextConversations = await conversationApi.list();
    setConversations(nextConversations);
  };

  const loadFiles = async (path = '') => {
    try {
      const fileList = await fileApi.list(path);
      setFiles(fileList);
      setCurrentPath(path);
    } catch (error: any) {
      console.error('Error fetching files:', error);
      appendLog('error', 'Не удалось загрузить файлы', `${path || '/'}\n\n${getErrorDetails(error)}`);
      setStatusMessage('Не удалось загрузить файлы. Открой логи.');
    }
  };

  const saveConversationManually = async (messagesToSave = messages) => {
    if (!messagesToSave.length) {
      setStatusMessage('Пока нечего сохранять.');
      return;
    }

    try {
      await conversationApi.save({
        id: currentConversationId,
        title: buildConversationTitle(messagesToSave),
        messages: messagesToSave,
      });
      await refreshConversations();
      setStatusMessage('Чат сохранён в локальную базу.');
      appendLog('info', 'Чат сохранён вручную', `Чат: ${currentConversationId}`);
    } catch (error: any) {
      console.error('Failed to save chat:', error);
      appendLog('error', 'Не удалось сохранить чат', getErrorDetails(error));
      setStatusMessage('Не удалось сохранить чат. Открой логи.');
    }
  };

  const handleSendMessage = async () => {
    if (loading || input.trim() === '') {
      return;
    }

    const userMessage: Message = { role: 'user', content: input.trim() };
    const nextMessages = [...messages, userMessage];
    const conversationTitle = buildConversationTitle(nextMessages);
    const controller = new AbortController();

    abortControllerRef.current = controller;
    setMessages(nextMessages);
    setInput('');
    setLoading(true);
    setStatusMessage('');

    try {
      const { response, fileContextInjected } = await chatApi.sendMessage(
        provider,
        model,
        nextMessages,
        persona,
        currentConversationId,
        conversationTitle,
        controller.signal,
      );

      const assistantMessage: Message = {
        role: 'assistant',
        content: fileContextInjected
          ? `Загружен контекст файла: ${fileContextInjected}\n\n${response}`
          : response,
      };

      setMessages((prev) => [...prev, assistantMessage]);

      if (fileContextInjected) {
        appendLog('info', 'Контекст файла добавлен в запрос к ассистенту', `Файл: ${fileContextInjected}`);
      }

      if (config.autoSaveChats) {
        await refreshConversations();
      }
    } catch (error: any) {
      const isCanceled = error?.code === 'ERR_CANCELED' || error?.name === 'CanceledError';
      if (isCanceled) {
        appendLog('info', 'Ответ ассистента остановлен', `Провайдер: ${provider}\nМодель: ${model}`);
        setStatusMessage('Ответ ассистента остановлен.');
      } else {
        const errorMessage = getErrorMessage(error);
        appendLog('error', 'Запрос к ассистенту завершился ошибкой', `Провайдер: ${provider}\nМодель: ${model}\nПерсона: ${selectedPersonaLabel}\n\n${getErrorDetails(error)}`);
        setMessages((prev) => [...prev, { role: 'assistant', content: `Ошибка: ${errorMessage}` }]);
        setStatusMessage('Ассистент завершился с ошибкой. Открой логи.');
      }
    } finally {
      abortControllerRef.current = null;
      setLoading(false);
    }
  };

  const handleStopAssistant = () => {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    setLoading(false);
    appendLog('info', 'Запрошена остановка', `Провайдер: ${provider}\nМодель: ${model}`);
    setStatusMessage('Ответ ассистента остановлен.');
  };

  const handleOpenConversation = async (conversationId: string) => {
    try {
      const conversation = await conversationApi.get(conversationId);
      setCurrentConversationId(conversation.id);
      setMessages(conversation.messages);
      setStatusMessage(`Чат загружен: ${conversation.title}`);
    } catch (error: any) {
      console.error('Failed to load conversation:', error);
      appendLog('error', 'Не удалось загрузить сохранённый чат', getErrorDetails(error));
      setStatusMessage('Не удалось загрузить выбранный чат. Открой логи.');
    }
  };

  const handleOpenConversationFromDatabase = async (conversationId: string) => {
    await handleOpenConversation(conversationId);
    setShowDatabasePage(false);
  };

  const handleNewChat = () => {
    setCurrentConversationId(createConversationId());
    setMessages([]);
    setInput('');
    setStatusMessage('Новый чат создан.');
  };

  const handleDeleteConversation = async (conversationId: string) => {
    if (!window.confirm('Удалить этот сохранённый чат?')) {
      return;
    }

    try {
      await conversationApi.delete(conversationId);
      await refreshConversations();

      if (conversationId === currentConversationId) {
        handleNewChat();
      }
    } catch (error: any) {
      console.error('Failed to delete conversation:', error);
      appendLog('error', 'Не удалось удалить чат', getErrorDetails(error));
      setStatusMessage('Не удалось удалить чат. Открой логи.');
    }
  };

  const handleFileClick = async (file: FileEntry) => {
    if (file.isDirectory) {
      await loadFiles(file.path);
      return;
    }

    try {
      const content = await fileApi.read(file.path);
      setFileContent({ name: file.name, path: file.path, content });
    } catch (error: any) {
      console.error('Error reading file:', error);
      appendLog('error', 'Не удалось открыть файл', `${file.path}\n\n${getErrorDetails(error)}`);
      setStatusMessage('Не удалось открыть файл. Открой логи.');
    }
  };

  const handleSaveFile = async () => {
    if (!fileContent) {
      return;
    }

    setFileSaving(true);
    try {
      await fileApi.save(fileContent.path, fileContent.content);
      setStatusMessage(`Файл сохранён: ${fileContent.name}`);
      await loadFiles(currentPath);
    } catch (error: any) {
      console.error('Error saving file:', error);
      appendLog('error', 'Не удалось сохранить файл', `${fileContent.path}\n\n${getErrorDetails(error)}`);
      setStatusMessage('Не удалось сохранить файл. Открой логи.');
    } finally {
      setFileSaving(false);
    }
  };

  const handleDeleteFile = async (file: FileEntry) => {
    if (!window.confirm(file.isDirectory ? 'Удалить эту папку со всем содержимым?' : 'Удалить этот файл?')) {
      return;
    }

    try {
      await fileApi.delete(file.path);
      await loadFiles(currentPath);
    } catch (error: any) {
      console.error('Error deleting file:', error);
      appendLog('error', file.isDirectory ? 'Не удалось удалить папку' : 'Не удалось удалить файл', `${file.path}\n\n${getErrorDetails(error)}`);
      setStatusMessage(file.isDirectory ? 'Не удалось удалить папку. Открой логи.' : 'Не удалось удалить файл. Открой логи.');
    }
  };

  const handleSelectedUpload = async (selectedFiles: File[], source: 'files' | 'folder') => {
    if (!selectedFiles.length) {
      return;
    }

    try {
      const relativePaths = selectedFiles.map((file) => (source === 'folder' ? file.webkitRelativePath || file.name : file.name));
      const result = await fileApi.upload(selectedFiles, { basePath: currentPath, relativePaths });
      await loadFiles(currentPath);

      appendLog(
        'info',
        source === 'folder' ? 'Папка загружена' : 'Файлы загружены',
        [
          `Текущая папка: ${currentPath || '/'}`,
          `Загружено: ${result.uploadedCount}`,
          result.savedPaths.length ? `Сохранено:\n${result.savedPaths.join('\n')}` : '',
          result.extractedArchives.length ? `Распаковано:\n${result.extractedArchives.join('\n')}` : '',
        ].filter(Boolean).join('\n\n'),
      );
      setStatusMessage(result.message);
    } catch (error: any) {
      console.error('Error uploading files:', error);
      appendLog(
        'error',
        source === 'folder' ? 'Не удалось загрузить папку' : 'Не удалось загрузить файлы',
        `${selectedFiles.map((file) => file.name).join(', ')}\n\n${getErrorDetails(error)}`,
      );
      setStatusMessage(source === 'folder' ? 'Не удалось загрузить папку. Открой логи.' : 'Не удалось загрузить файлы. Открой логи.');
    }
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    try {
      const files = Array.from(event.target.files || []);
      if (!files.length) {
        return;
      }

      // For chat input: upload and insert filename into message
      const relativePaths = files.map((file) => file.name);
      const result = await fileApi.upload(files, { basePath: currentPath, relativePaths });
      await loadFiles(currentPath);

      // Insert uploaded filenames into the message input
      const fileNames = result.savedPaths.map((p) => p.split('/').pop() || p).join(', ');
      setInput((prev) => prev + (prev ? ' ' : '') + fileNames);

      appendLog(
        'info',
        'Файлы загружены',
        [
          `Загружено: ${result.uploadedCount}`,
          result.savedPaths.length ? `Сохранено: ${result.savedPaths.join(', ')}` : '',
        ].filter(Boolean).join('\n'),
      );
      setStatusMessage(result.message);
    } catch (error: any) {
      console.error('Error uploading files:', error);
      appendLog(
        'error',
        'Не удалось загрузить файлы',
        `${Array.from(event.target.files || []).map((file) => file.name).join(', ')}\n\n${getErrorDetails(error)}`,
      );
      setStatusMessage('Не удалось загрузить файлы. Открой логи.');
    } finally {
      event.target.value = '';
    }
  };

  const handleFolderUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    try {
      await handleSelectedUpload(Array.from(event.target.files || []), 'folder');
    } finally {
      event.target.value = '';
    }
  };

  const handleDownload = async (pathToDownload = currentPath) => {
    try {
      const { blob, filename } = await fileApi.download(pathToDownload);
      downloadBlobFile(filename, blob);
      appendLog('info', 'Скачивание завершено', `Источник: ${pathToDownload || '/'}\nФайл: ${filename}`);
      setStatusMessage(`Скачано: ${filename}`);
    } catch (error: any) {
      console.error('Error downloading file:', error);
      appendLog('error', 'Не удалось скачать файл или папку', `${pathToDownload || '/'}\n\n${getErrorDetails(error)}`);
      setStatusMessage('Не удалось скачать файл или папку. Открой логи.');
    }
  };

  const handleSettingsSaved = (nextConfig: AssistantConfig) => {
    setConfig(nextConfig);
    setProvider(nextConfig.defaultProvider);
    setModel(getDefaultModel(nextConfig.defaultProvider, nextConfig.defaultModel));
    setPersona(nextConfig.defaultPersona);
    appendLog(
      'info',
      'Настройки обновлены',
      [
        `Провайдер: ${nextConfig.defaultProvider}`,
        `Модель: ${nextConfig.defaultModel}`,
        `Температура: ${nextConfig.temperature}`,
        `Top P: ${nextConfig.topP}`,
        `Стиль ответа: ${nextConfig.responseStyle}`,
        `Режим рассуждения: ${nextConfig.reasoningMode}`,
      ].join('\n'),
    );
    setStatusMessage('Настройки обновлены.');
  };

  const goBack = async () => {
    const parentPath = currentPath.split('/').slice(0, -1).join('/');
    await loadFiles(parentPath);
  };

  const downloadLogs = () => {
    if (!logs.length) {
      setStatusMessage('Пока нет логов для скачивания.');
      return;
    }

    downloadTextFile(`ai-sentinel-logs-${Date.now()}.txt`, buildLogExport(logs));
  };

  return (
    <div className="flex h-screen flex-col bg-gray-300 font-mono text-black">
      {showSettings && (
        <SettingsPage
          config={config}
          onClose={() => setShowSettings(false)}
          onSaved={handleSettingsSaved}
        />
      )}

      {showDatabasePage && (
        <DatabasePage
          conversations={conversations}
          currentConversationId={currentConversationId}
          autoSaveChats={config.autoSaveChats}
          onClose={() => setShowDatabasePage(false)}
          onOpenConversation={handleOpenConversationFromDatabase}
          onDeleteConversation={handleDeleteConversation}
        />
      )}

      {showLogs && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-70 p-4">
          <div className="flex h-[85vh] w-full max-w-5xl flex-col border-2 border-t-white border-l-white border-r-gray-500 border-b-gray-500 bg-gray-300 p-4 text-black">
            <div className="mb-3 flex items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold">Логи ассистента</h2>
                <p className="text-xs text-gray-700">Если ассистент ломается, открой это окно и посмотри последние ошибки и события.</p>
              </div>
              <div className="flex gap-2">
                <button onClick={downloadLogs} disabled={!logs.length} className={buttonClass}>Скачать логи</button>
                <button onClick={() => setLogs([])} disabled={!logs.length} className={buttonClass}>Очистить логи</button>
                <button onClick={() => setShowLogs(false)} className={buttonClass}>Закрыть</button>
              </div>
            </div>

            {!logs.length && (
              <div className="rounded border border-gray-500 bg-white p-3 text-sm text-gray-700">
                Логов пока нет. Ошибки и важные события ассистента появятся здесь.
              </div>
            )}

            <div className="flex-grow space-y-3 overflow-y-auto">
              {logs.map((log) => (
                <div key={log.id} className={`border-2 p-3 ${log.level === 'error' ? 'border-red-700 bg-red-100' : 'border-gray-500 bg-white'}`}>
                  <div className="flex items-center justify-between gap-3">
                    <div className="font-bold">{log.title}</div>
                    <div className="text-xs text-gray-700">{formatDate(log.time)} · {getLogLevelLabel(log.level)}</div>
                  </div>
                  <div className="mt-2 whitespace-pre-wrap break-words text-xs">{log.details}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {fileContent && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black bg-opacity-75 p-4">
          <div className="flex h-3/4 w-full max-w-4xl flex-col border-2 border-t-white border-l-white border-r-gray-500 border-b-gray-500 bg-gray-300 p-4 text-black">
            <div className="mb-3 flex items-center justify-between gap-3">
              <div>
                <h3 className="text-lg font-bold">{fileContent.name}</h3>
                <p className="text-xs text-gray-700">{fileContent.path}</p>
              </div>
              <div className="flex gap-2">
                <button onClick={() => downloadTextFile(fileContent.name, fileContent.content)} className={buttonClass}>Скачать код</button>
                <button onClick={() => setFileContent(null)} className={buttonClass}>Закрыть</button>
              </div>
            </div>
            <textarea
              value={fileContent.content}
              onChange={(event) => setFileContent({ ...fileContent, content: event.target.value })}
              className="flex-grow resize-none border-2 border-t-gray-500 border-l-gray-500 border-r-white border-b-white bg-white p-2 focus:outline-none"
            />
            <div className="mt-4 flex justify-end gap-3">
              <button onClick={handleSaveFile} disabled={fileSaving} className={buttonClass}>
                {fileSaving ? 'Сохранение...' : 'Сохранить файл'}
              </button>
            </div>
          </div>
        </div>
      )}

      <header className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-gray-500 p-3">
        <div>
          <h1 className="text-xl font-bold">AI Sentinel</h1>
          <p className="text-xs text-gray-700">Локальная база чатов, кнопка stop, скачивание кода, расширенные настройки поведения и встроенный просмотр логов.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button onClick={handleNewChat} className={buttonClass}>Новый чат</button>
          <button onClick={() => setShowDatabasePage(true)} className={buttonClass}>БД</button>
          <button onClick={() => void saveConversationManually()} className={buttonClass}>Сохранить чат</button>
          <button onClick={() => setShowLogs(true)} className={buttonClass}>Логи {logs.length ? `(${logs.length})` : ''}</button>
          <button onClick={() => setShowSettings(true)} className={buttonClass}>Настройки</button>
        </div>
      </header>

      <div className="flex min-h-0 flex-grow overflow-hidden">
        <aside className="flex w-full max-w-[21rem] flex-shrink-0 flex-col border-r-2 border-gray-500">
          <section className="flex min-h-0 flex-1 flex-col border-b-2 border-gray-500">
            <div className="flex items-center justify-between border-b-2 border-gray-500 p-2">
              <h2 className="font-bold">Сохранённые чаты</h2>
              <span className="text-xs text-gray-700">БД: {conversations.length}</span>
            </div>
            <div className="flex-grow space-y-2 overflow-y-auto p-2">
              {conversations.length === 0 && <div className="text-sm text-gray-700">Сохранённых чатов пока нет.</div>}
              {conversations.map((conversation) => (
                <div
                  key={conversation.id}
                  className={`cursor-pointer border p-2 ${conversation.id === currentConversationId ? 'border-blue-700 bg-blue-100' : 'border-gray-500 bg-gray-200 hover:bg-gray-100'}`}
                  onClick={() => void handleOpenConversation(conversation.id)}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="truncate font-bold">{conversation.title}</div>
                      <div className="text-xs text-gray-700">{conversation.messageCount} сообщений</div>
                      <div className="text-xs text-gray-700">{formatDate(conversation.updatedAt)}</div>
                    </div>
                    <button
                      onClick={(event) => {
                        event.stopPropagation();
                        void handleDeleteConversation(conversation.id);
                      }}
                      className="px-2 text-red-700"
                    >
                      X
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="flex min-h-0 flex-1 flex-col">
            <div className="flex items-center justify-between border-b-2 border-gray-500 p-2">
              <h2 className="font-bold">Файлы</h2>
              <div className="flex gap-2">
                <button onClick={() => fileInputRef.current?.click()} className={buttonClass}>Файлы</button>
                <button onClick={() => folderInputRef.current?.click()} className={buttonClass}>Папка</button>
                <button onClick={() => void handleDownload(currentPath)} className={buttonClass}>Скачать</button>
                <input type="file" ref={fileInputRef} onChange={handleFileUpload} multiple className="hidden" />
                <input type="file" ref={folderInputRef} onChange={handleFolderUpload} multiple className="hidden" />
              </div>
            </div>
            <div className="flex-grow overflow-y-auto p-2">
              <div className="pb-2 text-xs text-gray-700">Текущая папка: {currentPath || '/'}</div>
              {currentPath && (
                <div className="pb-2">
                  <button onClick={() => void goBack()} className={buttonClass}>..</button>
                </div>
              )}
              {files.map((file) => (
                <div key={file.path} className="flex items-center justify-between p-1 hover:bg-blue-700 hover:text-white">
                  <button className="flex min-w-0 flex-1 items-center gap-2 text-left" onClick={() => void handleFileClick(file)}>
                    <span>{file.isDirectory ? '[ПАПКА]' : '[ФАЙЛ]'}</span>
                    <span className="truncate">{file.name}</span>
                  </button>
                  <div className="flex items-center gap-1">
                    <button onClick={() => void handleDownload(file.path)} className="px-2 text-blue-700 hover:text-blue-300">↓</button>
                    <button onClick={() => void handleDeleteFile(file)} className="px-2 text-red-700 hover:text-red-300">X</button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </aside>

        <main className="flex min-w-0 flex-1 flex-col">
          <div className="flex items-center justify-between gap-3 border-b-2 border-gray-500 px-4 py-2 text-sm text-gray-800">
            <div className="min-w-0 flex-1 truncate">{statusMessage || `Провайдер: ${selectedProvider.label} | Модель: ${model}`}</div>
            {latestErrorLog && (
              <button onClick={() => setShowLogs(true)} className={buttonClass}>Открыть последнюю ошибку</button>
            )}
          </div>

          <div className="flex-grow space-y-4 overflow-y-auto p-4">
            {messages.length === 0 && (
              <div className="rounded border border-gray-500 bg-gray-200 p-3 text-sm">
                Начни чат, сохрани его в локальную базу, загружай файлы, открывай их в редакторе, скачивай код, смотри логи при ошибках или останавливай текущий запрос.
              </div>
            )}
            {messages.map((message, index) => (
              <div
                key={`${message.role}-${index}`}
                className={`max-w-3xl whitespace-pre-wrap border-2 p-3 ${message.role === 'user' ? 'ml-auto border-blue-300 bg-blue-200' : 'mr-auto border-gray-400 bg-white'}`}
              >
                <div className="mb-1 text-xs uppercase text-gray-600">{getRoleLabel(message.role)}</div>
                <div>{message.content}</div>
              </div>
            ))}
            {loading && <div className="mr-auto border-2 border-gray-400 bg-white p-3">Думаю...</div>}
            <div ref={messagesEndRef} />
          </div>

          <div className="border-t-2 border-gray-500 p-4">
            <div className="flex items-end gap-2">
              <textarea
                value={input}
                onChange={(event) => setInput(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' && !event.shiftKey) {
                    event.preventDefault();
                    void handleSendMessage();
                  }
                }}
                rows={2}
                className={`${inputClass} min-h-[3.5rem] resize-none leading-5`}
                placeholder={`Сообщение (${selectedPersonaLabel})...`}
              />
              <input
                type="file"
                id="chat-file-upload"
                onChange={handleFileUpload}
                multiple
                className="hidden"
              />
              <button
                onClick={() => document.getElementById('chat-file-upload')?.click()}
                className={buttonClass}
                title="Прикрепить файл"
              >
                📎
              </button>
              <button onClick={() => void handleSendMessage()} disabled={loading} className={buttonClass}>Отправить</button>
              <button onClick={handleStopAssistant} disabled={!loading} className={buttonClass}>Стоп</button>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
};

export default App;