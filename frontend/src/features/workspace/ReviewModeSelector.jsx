import { ShieldCheck, Zap, Sparkles, FileText, TestTube2, ScanLine } from 'lucide-react';
import { getReviewModeById } from '../../utils/languages';

const choices = [
  ['general', 'General', ScanLine],
  ['security', 'Security', ShieldCheck],
  ['performance', 'Performance', Zap],
  ['clean-code', 'Clean code', Sparkles],
  ['documentation', 'Docs', FileText],
  ['test-generation', 'Unit tests', TestTube2],
];

export default function ReviewModeSelector({ selected, onChange }) {
  return (
    <fieldset className="focus-field">
      <legend className="field-title">Review focus</legend>
      <div className="focus-grid">
        {choices.map(([id, label, Icon]) => (
          <label className="focus-option" key={id} title={getReviewModeById(id).description}>
            <input type="radio" name="focus" checked={id === selected} onChange={() => onChange(id)} />
            <Icon aria-hidden="true" size={17} />{label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
