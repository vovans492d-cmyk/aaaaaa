import React, { useState } from 'react';
import type { Message } from '../types';

interface AssistantPanelProps {
  messages: Message[];
  onSendMessage: (message: string) => void;
  onCommand: (command: string) => void;
}

export const AssistantPanel: React.FC<AssistantPanelProps> = ({
  messages,
  onSendMessage,
  onCommand,
}) => {
  const [input, setInput] = useState('');
  const [showCommands, setShowCommands] = useState(false);

  const handleSendMessage = () => {
    if (input.trim() === '') return;
    onSendMessage(input.trim());
    setInput('');
  };

  const handleCommand = () => {
    if (input.trim() === '') return;
    onCommand(input.trim());
    setInput('');
  };

  const getRoleColor = (role: Message["role"]) => {
    return role === 'user' ? 'text-blue-600' : 'text-green-600';
  };

  const getRoleLabel = (role: Message["role"]) => {
    return role === 'user' ? 'СООБЩЕНИЕ' : 'АССИСТЕНТ';
  };

  return (
    <div className="bg-gray-200 p-4 rounded-lg border-2 border-gray-500">
      <div className="mb-4">
        <h3 className="text-lg font-bold mb-2">Панель ассистента</h3>
        <div className="flex gap-2 mb-3">
          <button 
            onClick={handleSendMessage}
            className="px-3 py-1 text-sm text-black bg-blue-500 border-2 border-t-white border-l-white border-r-gray-500 border-b-gray-500 active:border-t-gray-500 active:border-l-gray-500 active:border-r-white active:border-b-white hover:bg-blue-600"
          >
            Отправить сообщение
          </button>
          <button 
            onClick={handleCommand}
            className="px-3 py-1 text-sm text-black bg-purple-500 border-2 border-t-white border-l-white border-r-gray-500 border-b-gray-500 active:border-t-gray-500 active:border-l-gray-500 active:border-r-white active:border-b-white hover:bg-purple-600"
          >
            Выполнить команду
          </button>
          <button 
            onClick={() => setShowCommands(!showCommands)}
            className="px-3 py-1 text-sm text-black bg-yellow-500 border-2 border-t-white border-l-white border-r-gray-500 border-b-gray-500 active:border-t-gray-500 active:border-l-gray-500 active:border-r-white active:border-b-white hover:bg-yellow-600"
          >
            {showCommands ? 'Скрыть' : 'Команды'}
          </button>
        </div>

        {showCommands && (
          <div className="bg-white p-4 rounded-lg border-2 border-gray-500">
            <h4 className="font-bold mb-2">Доступные команды</h4>
            <ul className="text-sm text-gray-700 space-y-1">
              <li><b>/temp:</b> - показать температуру</li>
              <li><b>/time:</b> - показать время</li>
              <li><b>/date:</b> - показать дату</li>
              <li><b>/uptime:</b> - время работы системы</li>
              <li><b>/ram:</b> - использование памяти</li>
              <li><b>/disk:</b> - информация о дисках</li>
              <li><b>/cpu:</b> - нагрузка на процессор</li>
              <li><b>/network:</b> - сетевые интерфейсы</li>
              <li><b>/process:</b> - запущенные процессы</li>
              <li><b>/log:</b> - показать логи</li>
              <li><b>/clear:</b> - очистить экран</li>
            </ul>
          </div>
        )}
      </div>

      <div className="space-y-2 mb-4">
        {messages.map((message, index) => (
          <div 
            key={index}
            className={`p-3 rounded-lg ${message.role === 'user' ? 'bg-blue-100' : 'bg-green-100'}`}
          >
            <div className="flex items-center justify-between mb-1">
              <span className={`font-bold ${getRoleColor(message.role)}`}>
                {getRoleLabel(message.role)}
              </span>
              <span className="text-xs text-gray-500">{index + 1}</span>
            </div>
            <div className="text-sm whitespace-pre-wrap break-words">
              {message.content}
            </div>
          </div>
        ))}
      </div>

      <div className="border-2 border-gray-500 bg-white p-3 rounded-lg">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
          placeholder="Введите сообщение или команду..."
          className="w-full px-3 py-2 border-2 border-gray-300 rounded-lg focus:outline-none focus:border-blue-500"
        />
      </div>
    </div>
  );
};