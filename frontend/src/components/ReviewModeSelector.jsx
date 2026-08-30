import React from 'react';
import { REVIEW_MODES } from '../utils/languages';
import { ShieldAlert, Zap, Sparkles, FileText, TestTube2, Code2 } from 'lucide-react';

const MODE_ICONS = {
  general: Code2,
  documentation: FileText,
  security: ShieldAlert,
  performance: Zap,
  'clean-code': Sparkles,
  'test-generation': TestTube2,
};

export default function ReviewModeSelector({ selected, onChange }) {
  return (
    <div className="mode-selector-container">
      <div className="selector-label-row">
        <label className="selector-label">Review Focus Mode</label>
        <span className="selector-hint-3d">Focus Area</span>
      </div>
      <div className="mode-pills">
        {REVIEW_MODES.map((mode) => {
          const IconComponent = MODE_ICONS[mode.id] || Code2;
          const isActive = selected === mode.id;

          return (
            <button
              key={mode.id}
              type="button"
              className={`mode-pill mode-pill--${mode.id} ${isActive ? 'mode-pill--active' : ''}`}
              onClick={() => onChange(mode.id)}
              title={mode.description}
            >
              <span className="mode-pill__icon-wrap">
                <IconComponent size={14} className="mode-pill__icon" />
              </span>
              <span className="mode-pill__text">{mode.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
