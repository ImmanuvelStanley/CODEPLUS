import "../../styles/dialogs.css";
import { useState } from 'react';
import Dialog from '../../components/Dialog';
import { getSavedAiSettings, saveAiSettings } from '../../api/client';
import { BRAND_CATALOG } from './catalog';

export default function ModelSettingsModal({ onClose, onSettingsSaved }) {
  const [draft, setDraft] = useState(getSavedAiSettings);
  const brand = BRAND_CATALOG.find(item => item.id === draft.provider) || BRAND_CATALOG[0];

  function changeBrand(event) {
    const next = BRAND_CATALOG.find(item => item.id === event.target.value);
    setDraft({ provider: next.id, model: next.models[0].id, apiKey: '' });
  }

  function save(event) {
    event.preventDefault();
    const settings = { provider: brand.id, model: draft.model, apiKey: draft.apiKey.trim() };
    saveAiSettings(settings);
    onSettingsSaved(settings);
    onClose();
  }

  return (
    <Dialog title="Model settings" onClose={onClose}>
      <form className="model-form" onSubmit={save}>
        <label>Provider
          <select value={brand.id} onChange={changeBrand}>
            {BRAND_CATALOG.map(item => <option key={item.id} value={item.id}>{item.brand}</option>)}
          </select>
        </label>
        <label>Model
          <select value={draft.model} onChange={event => setDraft({ ...draft, model: event.target.value })}>
            {!brand.models.some(item => item.id === draft.model) && <option>{draft.model}</option>}
            {brand.models.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
          </select>
        </label>
        {brand.id !== 'ollama' && (
          <label>Personal API key (optional)
            <input type="password" autoComplete="off" value={draft.apiKey}
              placeholder="Use the server configuration" onChange={event => setDraft({ ...draft, apiKey: event.target.value })} />
          </label>
        )}
        <p>Code and any personal key go to the CodePlus server. Your key stays in this tab’s memory until you reload. The server may use a configured Groq fallback or local checks.</p>
        <button className="cp-button primary">Save settings</button>
      </form>
    </Dialog>
  );
}
