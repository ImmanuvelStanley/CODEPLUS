import React, { useState } from 'react';
import ReactDiffViewer, { DiffMethod } from 'react-diff-viewer-continued';
import { Copy, Check, Code2, Columns, AlignJustify } from 'lucide-react';
import CodeRunner from './CodeRunner';
import { formatCodeSyntax } from '../utils/codeFormatter';

const lightDiffStyles = {
  variables: {
    light: {
      diffViewerBackground: '#ffffff',
      diffViewerColor: '#0f172a',
      diffViewerTitleBackground: '#f8fafc',
      diffViewerTitleColor: '#1e293b',
      diffViewerTitleBorderColor: 'var(--border-subtle, #e2e8f0)',
      addedBackground: '#ecfdf5',
      addedColor: '#15803d',
      removedBackground: '#fff1f2',
      removedColor: '#be123c',
      wordAddedBackground: '#86efac',
      wordRemovedBackground: '#fca5a5',
      addedGutterBackground: '#bbf7d0',
      removedGutterBackground: '#fecaca',
      gutterBackground: '#f8fafc',
      gutterBackgroundDark: '#f1f5f9',
      highlightBackground: '#e0e7ff',
      highlightGutterBackground: '#e0e7ff',
      codeFoldGutterBackground: '#f1f5f9',
      codeFoldBackground: '#f8fafc',
      emptyLineBackground: '#f8fafc',
      codeFoldContentColor: '#64748b',
    },
  },
  diffContainer: {
    width: '100%',
    minWidth: 'unset',
  },
  titleBlock: {
    padding: '8px 14px',
    fontSize: '12px',
    fontWeight: 700,
  },
  line: {
    padding: '2px 8px',
    fontSize: '12.5px',
    fontFamily: "'JetBrains Mono', 'Fira Code', monospace",
  },
  wordDiff: {
    padding: '1px 2px',
    borderRadius: '2px',
    display: 'inline',
  },
  gutter: {
    minWidth: '38px',
    width: '38px',
    padding: '0 4px',
    fontSize: '11.5px',
  },
  marker: {
    width: '20px',
    minWidth: '20px',
    padding: '0 2px',
    fontSize: '12px',
  },
  contentText: {
    fontFamily: "'JetBrains Mono', 'Fira Code', monospace",
    fontSize: '12.5px',
    lineHeight: '1.45',
  },
};

export default function CodeDiffView({ originalCode, refactoredCode, language = 'javascript', issues = [] }) {
  const [copied, setCopied] = useState(false);
  // Default to split view on desktop (>= 768px) and unified view on mobile (< 768px)
  const [viewMode, setViewMode] = useState(() => (typeof window !== 'undefined' && window.innerWidth < 768 ? 'unified' : 'split'));

  const cleanOriginal = formatCodeSyntax(originalCode, language);
  const cleanRefactored = formatCodeSyntax(refactoredCode, language);

  const handleCopy = () => {
    navigator.clipboard.writeText(cleanRefactored);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (!cleanRefactored) return null;

  return (
    <div style={{ marginTop: 24 }}>
      {/* Header controls for Diff View */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12, flexWrap: 'wrap', gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Code2 size={18} color="var(--accent-primary)" />
          <span style={{ fontWeight: 800, fontSize: '0.92rem', color: 'var(--text-primary)', fontFamily: 'var(--font-title)' }}>
            Code Comparison & Refactored Diff
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
          {/* View Mode Toggle */}
          <div className="tab-bar" style={{ padding: 3 }}>
            <button
              type="button"
              className={`tab-bar__item ${viewMode === 'split' ? 'tab-bar__item--active' : ''}`}
              onClick={() => setViewMode('split')}
              style={{ padding: '4px 10px', fontSize: '0.76rem' }}
            >
              <Columns size={13} /> Split
            </button>
            <button
              type="button"
              className={`tab-bar__item ${viewMode === 'unified' ? 'tab-bar__item--active' : ''}`}
              onClick={() => setViewMode('unified')}
              style={{ padding: '4px 10px', fontSize: '0.76rem' }}
            >
              <AlignJustify size={13} /> Unified
            </button>
            <button
              type="button"
              className={`tab-bar__item ${viewMode === 'raw' ? 'tab-bar__item--active' : ''}`}
              onClick={() => setViewMode('raw')}
              style={{ padding: '4px 10px', fontSize: '0.76rem' }}
            >
              Raw
            </button>
          </div>

          {/* Copy Refactored Code Button */}
          <button
            type="button"
            className="btn btn--secondary"
            onClick={handleCopy}
            style={{ padding: '6px 14px', fontSize: '0.78rem' }}
          >
            {copied ? (
              <>
                <Check size={14} color="var(--success)" /> Copied!
              </>
            ) : (
              <>
                <Copy size={14} /> Copy Code
              </>
            )}
          </button>
        </div>
      </div>

      {/* Diff Viewer Body */}
      {viewMode === 'raw' ? (
        <div style={{ background: '#ffffff', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-md)', padding: 16 }}>
          <pre style={{ margin: 0, fontFamily: 'var(--font-mono)', fontSize: '0.82rem', whiteSpace: 'pre-wrap', color: 'var(--text-primary)' }}>
            {cleanRefactored}
          </pre>
        </div>
      ) : (
        <div className={`diff-scroll-wrapper ${viewMode === 'split' ? 'diff-scroll-wrapper--split' : 'diff-scroll-wrapper--unified'}`}>
          {viewMode === 'unified' && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 16, padding: '8px 14px', background: '#f8fafc', borderBottom: '1px solid var(--border-subtle)', fontSize: '0.78rem', fontWeight: 700 }}>
              <span style={{ color: '#e11d48', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#e11d48' }} />
                Removed Lines (-)
              </span>
              <span style={{ color: '#0d9488', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#0d9488' }} />
                Added / Refactored Lines (+)
              </span>
            </div>
          )}
          <div className="diff-container">
            <ReactDiffViewer
              oldValue={cleanOriginal}
              newValue={cleanRefactored}
              splitView={viewMode === 'split'}
              useDarkTheme={false}
              styles={lightDiffStyles}
              compareMethod={DiffMethod.LINES}
              showDiffOnly={false}
              extraLinesSurroundingDiff={1000}
              leftTitle={viewMode === 'split' ? 'Original Code' : undefined}
              rightTitle={viewMode === 'split' ? 'Refactored Code' : undefined}
            />
          </div>
        </div>
      )}

      {/* Dual Compiler Execution & Comparison Engine */}
      <CodeRunner originalCode={cleanOriginal} refactoredCode={cleanRefactored} language={language} issues={issues} />
    </div>
  );
}
