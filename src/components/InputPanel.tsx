import React, { useState } from 'react';
import type { ProviderId, PersonaId } from '../types';
import { PROVIDERS, PERSONA_OPTIONS, getProvider, getDefaultModel } from '../constants';

interface InputPanelProps {
  messages: any[];
  input: string;
  setInput: (value: string) => void;
  provider: ProviderId;
  setProvider: (value: ProviderId) => void;
  model: string;
  setModel: (value: string) => void;
  persona: PersonaId;
  setPersona: (value: PersonaId) => void;
  onSendMessage: () => void;
  onStopAssistant: () => void;
  loading: boolean;
}

export const InputPanel: React.FC<InputPanelProps> = ({
  input,
  setInput,
  provider,
  setProvider,
  model,
  setModel,
  persona,
  setPersona,
  onSendMessage,
  onStopAssistant,
  loading,
}) => {
  const [showPersona, setShowPersona] = useState(false);
  const [showProvider, setShowProvider] = useState(false);

  const selectedProvider = getProvider(provider);
  const selectedPersonaLabel = PERSONA_OPTIONS.find((option) => option.id === persona)?.label ?? persona;

  const handleProviderChange = (nextProvider: ProviderId) => {
    setProvider(nextProvider);
    setModel(getDefaultModel(nextProvider));
  };

  return (
    <div className="bg-gray-200 p-4 rounded-lg border-2 border-gray-500">
      <div className="space-y-3 mb-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold">Настройки чата</h3>
          <button 
            onClick={() => setShowProvider(!showProvider)}
            className="px-3 py-1 text-sm text-black bg-gray-300 border-2 border-t-white border-l-white border-r-gray-500 border-b-gray-500 active:border-t-gray-500 active:border-l-gray-500 active:border-r-white active:border-b-white hover:bg-gray-400"
          >
            {selectedProvider.label}
          </button>
        </div>
        
        {showProvider && (
          <div className="bg-white p-3 rounded-lg border-2 border-gray-500">
            <div className="space-y-2">
              {PROVIDERS.map((prov) => (
                <button
                  key={prov.id}
                  onClick={() => {
                    handleProviderChange(prov.id);
                    setShowProvider(false);
                  }}
                  className={`w-full px-3 py-2 text-left border-2 border-gray-300 rounded-lg hover:bg-gray-50 ${
                    provider === prov.id ? 'bg-blue-500 text-white' : 'text-black'
                  }`}
                >
                  {prov.label}
                  {prov.freeTier && ' (бесплатно)'}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="space-y-3 mb-4">
        <div className="flex items-center justify-between">
          <label className="font-medium">Модель:</label>
          <select
            value={model}
            onChange={(e) => setModel(e.target.value)}
            className="px-3 py-2 bg-white border-2 border-gray-300 rounded-lg focus:outline-none focus:border-blue-500"
          >
            {selectedProvider.models.map((m) => (
              <option key={m.id} value={m.id}>
                {m.label}
                {m.free && ' [бесплатно]'}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="space-y-3 mb-4">
        <div className="flex items-center justify-between">
          <label className="font-medium">Персона:</label>
          <button 
            onClick={() => setShowPersona(!showPersona)}
            className="px-3 py-1 text-sm text-black bg-gray-300 border-2 border-t-white border-l-white border-r-gray-500 border-b-gray-500 active:border-t-gray-500 active:border-l-gray-500 active:border-r-white active:border-b-white hover:bg-gray-400"
          >
            {selectedPersonaLabel}
          </button>
        </div>
        
        {showPersona && (
          <div className="bg-white p-3 rounded-lg border-2 border-gray-500">
            <div className="space-y-2">
              {PERSONA_OPTIONS.map((personaOption) => (
                <button
                  key={personaOption.id}
                  onClick={() => {
                    setPersona(personaOption.id);
                    setShowPersona(false);
                  }}
                  className={`w-full px-3 py-2 text-left border-2 border-gray-300 rounded-lg hover:bg-gray-50 ${
                    persona === personaOption.id ? 'bg-blue-500 text-white' : 'text-black'
                  }`}
                >
                  {personaOption.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="flex items-center justify-between">
        <div className="flex-1">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Введите сообщение..."
            className="w-full px-3 py-2 bg-white border-2 border-gray-300 rounded-lg focus:outline-none focus:border-blue-500 resize-none"
            rows={2}
            disabled={loading}
          />
        </div>
        <div className="flex gap-2 ml-2">
          <button
            onClick={onSendMessage}
            disabled={loading || input.trim() === ''}
            className="px-4 py-2 text-black bg-green-500 border-2 border-t-white border-l-white border-r-gray-500 border-b-gray-500 active:border-t-gray-500 active:border-l-gray-500 active:border-r-white active:border-b-white hover:bg-green-600 disabled:opacity-50"
          >
            {loading ? 'Отправка...' : 'Отправить'}
          </button>
          <button
            onClick={onStopAssistant}
            disabled={!loading}
            className="px-4 py-2 text-black bg-red-500 border-2 border-t-white border-l-white border-r-gray-500 border-b-gray-500 active:border-t-gray-500 active:border-l-gray-500 active:border-r-white active:border-b-white hover:bg-red-600 disabled:opacity-50"
          >
            Стоп
          </button>
        </div>
      </div>
    </div>
  );
};