import { useState } from 'react';
import { FileCode2, Copy, Check, Maximize2, Minimize2, Trash2, Undo2 } from 'lucide-react';
import CodeEditor from './CodeEditor';
import { getLanguageById } from '../../utils/languages';

const suffix = { python: 'py', javascript: 'js', typescript: 'ts', csharp: 'cs', rust: 'rs', ruby: 'rb',
  kotlin: 'kt', shell: 'sh', r: 'R' };

export default function EditorPane({ sample, busy, code, language, file, onChange, issues, notify, restore, canRestore }) {
  const [expanded, setExpanded] = useState(false);
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      notify('Clipboard unavailable. Select the code and copy it manually.');
    }
  }
  const Expand = expanded ? Minimize2 : Maximize2;
  const CopyIcon = copied ? Check : Copy;
  const lines = code ? code.split('\n').length : 0;
  return (
    <section className="editor-pane" aria-label="Source editor" data-busy={busy} data-expanded={expanded}
      onKeyDown={event => { if (event.key === 'Escape' && !event.defaultPrevented) setExpanded(false); }}>
      <div className="pane-heading">
        <div className="file-tab" key={file || language}><FileCode2 size={17} /><span>{file || 'main.' + (suffix[language] || language)}</span>
          {sample && <small>Sample</small>}
        </div>
        <div className="pane-actions">
          {canRestore && <button title="Restore previous code" onClick={restore}><Undo2 size={16} /></button>}
          <button title="Copy code" disabled={!code} onClick={copy}><CopyIcon className={copied ? 'copy-confirmed' : undefined} size={16} /></button>
          <button title="Clear editor" disabled={!code} onClick={() => onChange('')}><Trash2 size={16} /></button>
          <button aria-expanded={expanded} title={expanded ? 'Collapse editor' : 'Expand editor'} onClick={() => setExpanded(!expanded)}>
            <Expand size={16} />
          </button>
        </div>
      </div>
      <CodeEditor code={code} language={language} onChange={onChange} issues={issues}
        height="var(--editor-height)" minHeight="275px" />
      <div className="pane-status">
        <span key={language}>{getLanguageById(language)?.label}</span>
        {issues?.length > 0 && <span>{issues.length} findings</span>}
        <span>{lines} {lines === 1 ? 'line' : 'lines'} · {code.length.toLocaleString()} characters</span>
      </div>
    </section>
  );
}
