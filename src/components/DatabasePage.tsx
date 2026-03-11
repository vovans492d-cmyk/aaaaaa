import React from 'react';
import type { ConversationSummary } from '../types';

interface DatabasePageProps {
  conversations: ConversationSummary[];
  currentConversationId: string;
  autoSaveChats: boolean;
  onClose: () => void;
  onOpenConversation: (conversationId: string) => void | Promise<void>;
  onDeleteConversation: (conversationId: string) => void | Promise<void>;
}

const buttonClass = 'px-4 py-1 text-black bg-gray-300 border-2 border-t-white border-l-white border-r-gray-500 border-b-gray-500 active:border-t-gray-500 active:border-l-gray-500 active:border-r-white active:border-b-white disabled:opacity-50';
const formatDate = (dateValue: string) => new Date(dateValue).toLocaleString();

const DatabasePage: React.FC<DatabasePageProps> = ({
  conversations,
  currentConversationId,
  autoSaveChats,
  onClose,
  onOpenConversation,
  onDeleteConversation,
}) => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-70 p-4 font-mono">
      <div className="flex max-h-[90vh] w-full max-w-6xl flex-col overflow-hidden border-2 border-t-white border-l-white border-r-gray-500 border-b-gray-500 bg-gray-300 p-4 text-black">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold">База данных чатов</h2>
            <p className="text-xs text-gray-700">Локально сохранённые диалоги ассистента</p>
          </div>
          <button onClick={onClose} className={buttonClass}>Назад</button>
        </div>

        <div className="mb-4 grid gap-3 md:grid-cols-3">
          <div className="border border-gray-500 bg-white p-3">
            <div className="text-xs text-gray-700">Всего записей</div>
            <div className="text-2xl font-bold">{conversations.length}</div>
          </div>
          <div className="border border-gray-500 bg-white p-3">
            <div className="text-xs text-gray-700">Активный чат</div>
            <div className="truncate font-bold">{conversations.find((item) => item.id === currentConversationId)?.title || 'Не выбран'}</div>
          </div>
          <div className="border border-gray-500 bg-white p-3">
            <div className="text-xs text-gray-700">Автосохранение</div>
            <div className="font-bold">{autoSaveChats ? 'Включено' : 'Выключено'}</div>
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto border border-gray-500 bg-gray-200 p-3">
          {conversations.length === 0 ? (
            <div className="border border-gray-500 bg-white p-4 text-sm text-gray-700">
              В базе пока нет сохранённых чатов.
            </div>
          ) : (
            <div className="space-y-3">
              {conversations.map((conversation) => (
                <div
                  key={conversation.id}
                  className={`border p-3 ${conversation.id === currentConversationId ? 'border-blue-700 bg-blue-100' : 'border-gray-500 bg-white'}`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-bold">{conversation.title}</div>
                      <div className="mt-1 text-xs text-gray-700">Сообщений: {conversation.messageCount}</div>
                      <div className="text-xs text-gray-700">Создан: {formatDate(conversation.createdAt)}</div>
                      <div className="text-xs text-gray-700">Обновлён: {formatDate(conversation.updatedAt)}</div>
                    </div>
                    <div className="flex shrink-0 gap-2">
                      <button onClick={() => void onOpenConversation(conversation.id)} className={buttonClass}>Открыть</button>
                      <button
                        onClick={(event) => {
                          event.stopPropagation();
                          void onDeleteConversation(conversation.id);
                        }}
                        className={buttonClass}
                      >
                        Удалить
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default DatabasePage;