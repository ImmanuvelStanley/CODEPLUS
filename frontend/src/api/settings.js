const storageKey = 'codeplus_ai_settings';
const defaults = { provider: 'groq', model: 'openai/gpt-oss-120b', apiKey: '' };
let active = null;

export function getSavedAiSettings() {
  if (active) return { ...active };
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (saved?.provider && saved?.model) {
      const { provider, model } = saved;
      // Older versions persisted personal keys. Retain only non-secret preferences.
      if ('apiKey' in saved) localStorage.setItem(storageKey, JSON.stringify({ provider, model }));
      return { provider, model, apiKey: '' };
    }
  } catch { /* Storage may be disabled. */ }
  return { ...defaults };
}

export function saveAiSettings({ provider, model, apiKey = '' }) {
  active = { provider, model, apiKey };
  try {
    localStorage.setItem(storageKey, JSON.stringify({ provider, model }));
  } catch { /* The active choice still works for this tab. */ }
}

export function getAiHeaders() {
  const { provider, model, apiKey } = getSavedAiSettings();
  const headers = { 'x-ai-provider': provider, 'x-ai-model': model };
  if (apiKey) headers['x-custom-api-key'] = apiKey;
  try {
    const ip = localStorage.getItem('codeplus_device_ip');
    if (ip) headers['x-client-ip'] = ip;
  } catch { /* The API can resolve its own client address. */ }
  return headers;
}
