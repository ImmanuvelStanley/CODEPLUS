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

const hints = {
  general: 'Check logic, readability and potential bugs.',
  security: 'Check input handling and data protection.',
  performance: 'Look for slow operations and wasted memory.',
  'clean-code': 'Simplify naming, structure and repetition.',
  documentation: 'Check clarity, examples and missing steps.',
  'test-generation': 'Suggest tests for common and edge cases.',
};

export default function ReviewModeSelector({ selected, onChange }) {
  return (
    <fieldset className="focus-field" aria-describedby="focus-hint">
      <legend className="field-title">Review focus</legend>
      <div className="focus-grid">
        {choices.map(([id, label, Icon]) => (
          <label className="focus-option" data-mode={id} key={id} title={getReviewModeById(id).description}>
            <input type="radio" name="focus" checked={id === selected} onChange={() => onChange(id)} />
            <Icon aria-hidden="true" size={17} />{label}
          </label>
        ))}
      </div>
      <p className="focus-hint" id="focus-hint" aria-live="polite"><span key={selected}>{hints[selected]}</span></p>
    </fieldset>
  );
}
