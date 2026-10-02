import React, { useState, useEffect } from 'react';
import { Cpu, X, Key, ShieldCheck, Zap, Sparkles, Check, Globe, HelpCircle, Eye, EyeOff } from 'lucide-react';
import { getSavedAiSettings, saveAiSettings } from '../api/client';

const PROVIDER_METADATA = {
  groq: {
    name: 'Groq Cloud (Default)',
    badge: 'Ultra-Fast',
    badgeClass: 'badge--emerald',
    description: 'Sub-second real-time streaming powered by Llama 3.3 and DeepSeek R1 Distill.',
    keyPlaceholder: 'gsk_... (Optional, default key active)',
    docsUrl: 'https://console.groq.com/keys',
    models: [
      { id: 'openai/gpt-oss-120b', name: 'GPT-OSS 120B (Deep Reasoning & Code)' },
      { id: 'qwen/qwen3.8-27b', name: 'Qwen 3.8 27B (Code Specialist)' },
      { id: 'openai/gpt-oss-20b', name: 'GPT-OSS 20B (Ultra-Fast Instant)' },
      { id: 'llama-3.3-70b-versatile', name: 'Llama 3.3 70B' },
      { id: 'deepseek-r1-distill-llama-70b', name: 'DeepSeek R1 Distill 70B' },
    ],
  },
  claude: {
    name: 'Anthropic Claude',
    badge: 'Architect Grade',
    badgeClass: 'badge--purple',
    description: 'World-class code refactoring, complex bug detection, and architecture reviews.',
    keyPlaceholder: 'sk-ant-api03-...',
    docsUrl: 'https://console.anthropic.com/settings/keys',
    models: [
      { id: 'claude-3-5-sonnet-20241022', name: 'Claude 3.5 Sonnet (State of the Art)' },
      { id: 'claude-3-5-haiku-20241022', name: 'Claude 3.5 Haiku (Fast & Lightweight)' },
      { id: 'claude-3-opus-20240229', name: 'Claude 3 Opus (Complex Logic)' },
    ],
  },
  openai: {
    name: 'OpenAI',
    badge: 'Multi-Modal',
    badgeClass: 'badge--blue',
    description: 'High-precision logic, strict adherence to standards, and rigorous security checks.',
    keyPlaceholder: 'sk-proj-...',
    docsUrl: 'https://platform.openai.com/api-keys',
    models: [
      { id: 'gpt-4o', name: 'GPT-4o (Omni Intelligence)' },
      { id: 'gpt-4o-mini', name: 'GPT-4o Mini (Fast & Cheap)' },
      { id: 'o3-mini', name: 'o3-mini (Reasoning Focus)' },
    ],
  },
  gemini: {
    name: 'Google Gemini',
    badge: '1M+ Context',
    badgeClass: 'badge--amber',
    description: 'Massive context windows capable of analyzing full repository structures.',
    keyPlaceholder: 'AIzaSy...',
    docsUrl: 'https://aistudio.google.com/app/apikey',
    models: [
      { id: 'gemini-2.5-flash', name: 'Gemini 2.5 Flash (Next-Gen Hybrid)' },
      { id: 'gemini-1.5-pro', name: 'Gemini 1.5 Pro (Deep Multimodal)' },
      { id: 'gemini-1.5-flash', name: 'Gemini 1.5 Flash (Instant)' },
    ],
  },
  ollama: {
    name: 'Local Ollama',
    badge: '100% Private',
    badgeClass: 'badge--indigo',
    description: 'Runs entirely on your localhost. Zero code ever leaves your machine.',
    keyPlaceholder: 'Not required (Local daemon: http://127.0.0.1:11434)',
    docsUrl: 'https://ollama.ai',
    models: [
      { id: 'qwen2.5-coder:latest', name: 'Qwen 2.5 Coder (Top Coding Benchmark)' },
      { id: 'deepseek-coder:latest', name: 'DeepSeek Coder' },
      { id: 'codellama:latest', name: 'CodeLlama' },
    ],
  },
};

export default function ModelSettingsModal({ isOpen, onClose, onSettingsSaved }) {
  const [provider, setProvider] = useState('groq');
  const [model, setModel] = useState('llama-3.3-70b-versatile');
  const [apiKey, setApiKey] = useState('');
  const [showKey, setShowKey] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    if (isOpen) {
      const saved = getSavedAiSettings();
      setProvider(saved.provider || 'groq');
      setModel(saved.model || PROVIDER_METADATA[saved.provider || 'groq']?.models[0]?.id || 'llama-3.3-70b-versatile');
      setApiKey(saved.apiKey || '');
      setSavedNotice(false);
    }
  }, [isOpen]);

  const handleProviderSelect = (newProvider) => {
    setProvider(newProvider);
    const defaultMod = PROVIDER_METADATA[newProvider]?.models[0]?.id || '';
    setModel(defaultMod);
  };

  const handleSave = (e) => {
    e.preventDefault();
    const settings = {
      provider,
      model,
      apiKey: apiKey.trim(),
    };
    saveAiSettings(settings);
    setSavedNotice(true);
    onSettingsSaved?.(settings);
    setTimeout(() => {
      onClose();
    }, 900);
  };

  if (!isOpen) return null;

  const currentProviderInfo = PROVIDER_METADATA[provider] || PROVIDER_METADATA.groq;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card modal-card--ai-settings" onClick={(e) => e.stopPropagation()}>
        <div className="modal-card__header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div className="modal-card__icon-box">
              <Cpu size={20} color="var(--accent-primary)" />
            </div>
            <div>
              <h3 className="modal-card__title">AI Engine & Multi-Model Settings</h3>
              <p className="modal-card__subtitle">Choose your intelligence provider or bring your own API key (BYOK)</p>
            </div>
          </div>
          <button type="button" className="modal-close-btn" onClick={onClose} title="Close Settings">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSave} className="modal-card__body">
          {/* Provider Selection Tabs */}
          <div className="settings-section">
            <label className="settings-label">Select AI Provider</label>
            <div className="provider-grid">
              {Object.entries(PROVIDER_METADATA).map(([pKey, pInfo]) => (
                <button
                  type="button"
                  key={pKey}
                  className={`provider-card${provider === pKey ? ' provider-card--active' : ''}`}
                  onClick={() => handleProviderSelect(pKey)}
                >
                  <div className="provider-card__header">
                    <span className="provider-card__title">{pInfo.name.split(' (')[0]}</span>
                    <span className={`provider-card__badge ${pInfo.badgeClass}`}>{pInfo.badge}</span>
                  </div>
                  <p className="provider-card__desc">{pInfo.description}</p>
                </button>
              ))}
            </div>
          </div>

          {/* Model Selection Dropdown */}
          <div className="settings-section">
            <label className="settings-label" htmlFor="model-select">
              Model Selection
            </label>
            <div className="select-wrapper">
              <select
                id="model-select"
                className="settings-select"
                value={model}
                onChange={(e) => setModel(e.target.value)}
              >
                {currentProviderInfo.models.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* API Key Input (BYOK) */}
          <div className="settings-section">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
              <label className="settings-label" htmlFor="api-key-input">
                <Key size={14} style={{ display: 'inline', marginRight: 6, verticalAlign: -2 }} />
                {provider === 'groq' ? 'Custom Groq API Key (Optional)' : `${currentProviderInfo.name.split(' (')[0]} API Key`}
              </label>
              {currentProviderInfo.docsUrl && (
                <a
                  href={currentProviderInfo.docsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="settings-link"
                >
                  Get Key <Globe size={11} style={{ marginLeft: 3, verticalAlign: -1 }} />
                </a>
              )}
            </div>

            <div className="key-input-wrap">
              <input
                id="api-key-input"
                type={showKey ? 'text' : 'password'}
                className="settings-input"
                placeholder={currentProviderInfo.keyPlaceholder}
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                autoComplete="off"
                spellCheck="false"
              />
              <button
                type="button"
                className="key-toggle-btn"
                onClick={() => setShowKey(!showKey)}
                title={showKey ? 'Hide key' : 'Show key'}
              >
                {showKey ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>

            <p className="settings-hint">
              <ShieldCheck size={13} color="#059669" style={{ display: 'inline', marginRight: 4, verticalAlign: -2 }} />
              Keys are encrypted in browser local storage and transmitted over HTTPS directly to the API endpoint.
            </p>
          </div>

          {/* Action Footer */}
          <div className="modal-card__footer">
            <button type="button" className="btn btn--ghost" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn--primary btn--glow">
              {savedNotice ? (
                <>
                  <Check size={16} />
                  Settings Applied!
                </>
              ) : (
                <>
                  <Zap size={16} />
                  Save & Apply Engine
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
