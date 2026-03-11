import React, { useEffect, useMemo, useState } from 'react';
import { configApi } from '../services/api';
import { DEFAULT_CONFIG, PERSONA_OPTIONS, PROVIDERS, getDefaultModel, getProvider } from '../constants';
import type { AssistantConfig, PersonaId, ProviderId } from '../types';

interface SettingsProps {
  config: AssistantConfig;
  onClose: () => void;
  onSaved: (config: AssistantConfig) => void;
}

const inputClass = 'w-full px-2 py-1 bg-white border-2 border-t-gray-500 border-l-gray-500 border-r-white border-b-white focus:outline-none';
const buttonClass = 'px-4 py-1 text-black bg-gray-300 border-2 border-t-white border-l-white border-r-gray-500 border-b-gray-500 active:border-t-gray-500 active:border-l-gray-500 active:border-r-white active:border-b-white disabled:opacity-50';

const RESPONSE_STYLE_OPTIONS = [
  { value: 'concise', label: 'Краткий' },
  { value: 'balanced', label: 'Сбалансированный' },
  { value: 'detailed', label: 'Подробный' },
];

const REASONING_MODE_OPTIONS = [
  { value: 'fast', label: 'Быстрый' },
  { value: 'balanced', label: 'Сбалансированный' },
  { value: 'deep', label: 'Глубокий' },
];

const SettingsPage: React.FC<SettingsProps> = ({ config, onClose, onSaved }) => {
  const [form, setForm] = useState<AssistantConfig>(config);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [saveError, setSaveError] = useState('');

  useEffect(() => {
    setForm(config);
  }, [config]);

  const selectedProvider = useMemo(() => getProvider(form.defaultProvider), [form.defaultProvider]);

  const updateField = <K extends keyof AssistantConfig>(key: K, value: AssistantConfig[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleDefaultProviderChange = (providerId: ProviderId) => {
    updateField('defaultProvider', providerId);
    updateField('defaultModel', getDefaultModel(providerId));
  };

  const handleSave = async () => {
    setSaving(true);
    setSaved(false);
    setSaveError('');

    try {
      const normalizedConfig: AssistantConfig = {
        ...DEFAULT_CONFIG,
        ...form,
        defaultModel: getDefaultModel(form.defaultProvider, form.defaultModel),
        temperature: Number(form.temperature),
        topP: Number(form.topP),
        maxTokens: Number(form.maxTokens),
      };

      const savedConfig = await configApi.save(normalizedConfig);
      setForm(savedConfig);
      onSaved(savedConfig);
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch (error: any) {
      console.error('Failed to save config', error);
      setSaveError(error?.response?.data?.error || error?.message || 'Не удалось сохранить настройки.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-70 p-4 font-mono">
      <div className="max-h-[90vh] w-full max-w-5xl overflow-y-auto border-2 border-t-white border-l-white border-r-gray-500 border-b-gray-500 bg-gray-300 p-4 text-black">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold">Настройки ассистента</h2>
            <p className="text-xs text-gray-700">Ты можешь настроить поведение сейчас, а API-ключи добавить позже.</p>
          </div>
          <button onClick={onClose} className={buttonClass}>Закрыть</button>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <section className="space-y-3 rounded border border-gray-500 bg-gray-200 p-3">
            <h3 className="font-bold">Основные настройки чата</h3>
            <div>
              <label className={"mb-1 block"}>Помощник</label>
              <select className={inputClass} value={form.defaultPersona} onChange={(e) => updateField('defaultPersona', e.target.value as PersonaId)}>
                {PERSONA_OPTIONS.map((option) => (
                  <option key={option.id} value={option.id}>{option.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className={"mb-1 block"}>Провайдер</label>
              <select className={inputClass} value={form.defaultProvider} onChange={(e) => handleDefaultProviderChange(e.target.value as ProviderId)}>
                {PROVIDERS.map((provider) => (
                  <option key={provider.id} value={provider.id}>
                    {provider.label}{provider.freeTier ? ' (есть бесплатный тариф)' : ''}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={"mb-1 block"}>Модель</label>
              <select className={inputClass} value={form.defaultModel} onChange={(e) => updateField('defaultModel', e.target.value)}>
                {selectedProvider.models.map((model) => (
                  <option key={model.id} value={model.id}>
                    {model.label}{model.free ? ' [бесплатно]' : ''}
                  </option>
                ))}
              </select>
            </div>
          </section>

          <section className="space-y-3 rounded border border-gray-500 bg-gray-200 p-3">
            <h3 className="font-bold">API-ключи</h3>
            <div>
              <label className="mb-1 block">API-ключ Gemini</label>
              <input className={inputClass} type="password" value={form.GEMINI_API_KEY} onChange={(e) => updateField('GEMINI_API_KEY', e.target.value)} />
            </div>
            <div>
              <label className="mb-1 block">API-ключ DeepSeek</label>
              <input className={inputClass} type="password" value={form.DEEPSEEK_API_KEY} onChange={(e) => updateField('DEEPSEEK_API_KEY', e.target.value)} />
            </div>
            <div>
              <label className="mb-1 block">API-ключ Groq</label>
              <input className={inputClass} type="password" value={form.GROQ_API_KEY} onChange={(e) => updateField('GROQ_API_KEY', e.target.value)} />
            </div>
            <div>
              <label className="mb-1 block">API-ключ OpenRouter</label>
              <input className={inputClass} type="password" value={form.OPENROUTER_API_KEY} onChange={(e) => updateField('OPENROUTER_API_KEY', e.target.value)} />
            </div>
            <div className="rounded border border-gray-500 bg-white p-2 text-sm">
              <p className="font-bold">Доступны бесплатные провайдеры</p>
              <ul className="mt-2 list-disc pl-5">
                {PROVIDERS.filter((provider) => provider.freeTier).map((provider) => (
                  <li key={provider.id}>{provider.label}</li>
                ))}
              </ul>
            </div>
          </section>

          <section className="space-y-3 rounded border border-gray-500 bg-gray-200 p-3">
            <h3 className="font-bold">Параметры модели</h3>
            <div className="grid gap-3 md:grid-cols-3">
              <div>
                <label className="mb-1 block">Температура</label>
                <input className={inputClass} type="number" min="0" max="2" step="0.1" value={form.temperature} onChange={(e) => updateField('temperature', Number(e.target.value))} />
              </div>
              <div>
                <label className="mb-1 block">Top P</label>
                <input className={inputClass} type="number" min="0" max="1" step="0.05" value={form.topP} onChange={(e) => updateField('topP', Number(e.target.value))} />
              </div>
              <div>
                <label className="mb-1 block">Макс. токенов</label>
                <input className={inputClass} type="number" min="128" max="8192" step="128" value={form.maxTokens} onChange={(e) => updateField('maxTokens', Number(e.target.value))} />
              </div>
            </div>
          </section>

          <section className="space-y-3 rounded border border-gray-500 bg-gray-200 p-3">
            <h3 className="font-bold">Расширенное поведение модели</h3>
            <div>
              <label className="mb-1 block">Стиль ответа</label>
              <select className={inputClass} value={form.responseStyle} onChange={(e) => updateField('responseStyle', e.target.value)}>
                {RESPONSE_STYLE_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>{option.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block">Режим рассуждения</label>
              <select className={inputClass} value={form.reasoningMode} onChange={(e) => updateField('reasoningMode', e.target.value)}>
                {REASONING_MODE_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>{option.label}</option>
                ))}
              </select>
            </div>
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={form.askClarifyingQuestions} onChange={(e) => updateField('askClarifyingQuestions', e.target.checked)} />
              Задавать уточняющие вопросы, если запрос неоднозначный
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={form.preferCodeResponses} onChange={(e) => updateField('preferCodeResponses', e.target.checked)} />
              Предпочитать ответы с кодом для программных задач
            </label>
          </section>

          <section className="space-y-3 rounded border border-gray-500 bg-gray-200 p-3 md:col-span-2">
            <h3 className="font-bold">Автоматизация</h3>
            <div className="grid gap-3 md:grid-cols-2">
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={form.autoReadFiles} onChange={(e) => updateField('autoReadFiles', e.target.checked)} />
                Автоматически читать упомянутые загруженные файлы в контекст
              </label>
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={form.autoSaveChats} onChange={(e) => updateField('autoSaveChats', e.target.checked)} />
                Автоматически сохранять чаты в локальную базу
              </label>
            </div>
            <div className="rounded border border-gray-500 bg-white p-2 text-sm text-gray-700">
              Эти настройки поведения сохраняются локально и начнут применяться, как только ты добавишь ключ провайдера.
            </div>
          </section>
        </div>

        <div className="mt-6 flex items-center justify-between gap-3">
          <div>
            <span className="text-green-700">{saved ? 'Настройки сохранены.' : ''}</span>
            {saveError && <div className="text-red-700">{saveError}</div>}
          </div>
          <div className="flex gap-3">
            <button onClick={() => setForm(config)} className={buttonClass}>Сбросить</button>
            <button onClick={handleSave} disabled={saving} className={buttonClass}>
              {saving ? 'Сохранение...' : 'Сохранить настройки'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SettingsPage;