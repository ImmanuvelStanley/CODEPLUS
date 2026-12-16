import { Bot, ChevronDown, GitCompare, SlidersHorizontal, Sparkles, CircleStop } from 'lucide-react';
import { BRAND_CATALOG } from '../models/catalog';
import ReviewModeSelector from './ReviewModeSelector';
import LanguageSelector from './LanguageSelector';

export default function ReviewSettings({
  settings, language, onLanguage, mode, onMode, open, submit, cancel, busy, comparing, empty,
}) {
  const brand = BRAND_CATALOG.find(item => item.id === settings.provider);
  const model = brand?.models.find(item => item.id === settings.model);
  const shortcut = /Mac|iPhone|iPad/.test(globalThis.navigator?.platform || '') ? '⌘' : 'Ctrl';
  return (
    <aside className="setup-card" aria-label="Review setup">
      <h2><SlidersHorizontal size={19} /> Review setup</h2>
      <LanguageSelector selected={language} onChange={onLanguage} />
      <ReviewModeSelector selected={mode} onChange={onMode} />
      <div>
        <span className="field-title">AI model</span>
        <button className="model-field" onClick={() => open('settings')} aria-label="Choose AI model">
          <Bot size={18} /><span key={settings.provider + settings.model}>{model?.name || settings.model}</span>
          <small>{brand?.brand.replace(' Cloud', '') || settings.provider}</small><ChevronDown size={16} />
        </button>
      </div>
      <div className="review-actions">
        {busy ? (
          <button className="cp-button cancel" onClick={cancel}>
            <CircleStop size={18} />Cancel {comparing ? 'comparison' : 'review'}
          </button>
        ) : (
          <button className="cp-button primary" onClick={submit} disabled={empty} aria-keyshortcuts="Control+Enter Meta+Enter">
            <Sparkles size={17} />{mode === 'documentation' ? 'Review document' : 'Review code'}
            <kbd aria-hidden="true">{shortcut} ↵</kbd>
          </button>
        )}
        <button className="cp-button" onClick={() => open('compare')} disabled={busy || empty}>
          <GitCompare size={17} />Compare models
        </button>
      </div>
    </aside>
  );
}
