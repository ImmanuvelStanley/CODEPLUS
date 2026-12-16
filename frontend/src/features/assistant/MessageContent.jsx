import React, { useState } from 'react';
import { Code2, Zap, Check, Copy, FileText } from 'lucide-react';
import { formatCodeSyntax } from '../../utils/codeFormatter';

/**
 * Claude Code Terminal & Formatter: Cleanly distinguishes code blocks, diffs, and explanations.
 */
export default function MessageContent({ content, isStreaming, onApplyCode }) {
  const [activeTab, setActiveTab] = useState('all'); // 'all' | 'explanation' | 'code'

  if (!content) {
    if (isStreaming) {
      return (
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '10px 0', fontSize: '0.82rem', color: 'var(--text-muted)' }}>
          <span className="btn__spinner" style={{ width: 14, height: 14, borderColor: 'var(--accent-primary)' }} />
          <span>Synthesizing precise technical answer...</span>
        </div>
      );
    }
    return null;
  }

  // Cleanly strip any <think>...</think> reasoning tags and all emojis so only clean, professional text is shown
  const mainContent = content
    .replace(/<think>[\s\S]*?(?:<\/think>|$)/gi, '')
    .replace(/[\u{1F600}-\u{1F64F}\u{1F300}-\u{1F5FF}\u{1F680}-\u{1F6FF}\u{1F700}-\u{1F77F}\u{1F780}-\u{1F7FF}\u{1F800}-\u{1F8FF}\u{1F900}-\u{1F9FF}\u{1FA00}-\u{1FA6F}\u{1FA70}-\u{1FAFF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}\u{2300}-\u{23FF}\u{2B50}\u{FE0F}]/gu, '')
    .trim();

  if (!mainContent) {
    if (isStreaming) {
      return (
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '10px 0', fontSize: '0.82rem', color: 'var(--text-muted)' }}>
          <span className="btn__spinner" style={{ width: 14, height: 14, borderColor: 'var(--accent-primary)' }} />
          <span>Synthesizing precise technical answer...</span>
        </div>
      );
    }
    return (
      <div style={{ padding: '8px 0', fontSize: '0.84rem', color: 'var(--text-muted)', fontStyle: 'italic' }}>
        Analysis complete.
      </div>
    );
  }

  // Split mainContent by markdown code blocks: ```lang ... ``` with CRLF and whitespace resilience
  const parts = [];
  const regex = /```([a-zA-Z0-9_\-\+]*)[^\S\r\n]*(?:\r?\n)([\s\S]*?)```/g;
  let lastIndex = 0;
  let match;

  while ((match = regex.exec(mainContent)) !== null) {
    if (match.index > lastIndex) {
      const text = mainContent.substring(lastIndex, match.index).trim();
      if (text) {
        parts.push({
          type: 'text',
          text: text,
        });
      }
    }
    parts.push({
      type: 'code',
      language: (match[1] || 'code').trim().toLowerCase(),
      code: match[2].trim(),
    });
    lastIndex = regex.lastIndex;
  }

  if (lastIndex < mainContent.length) {
    const remaining = mainContent.substring(lastIndex);
    const unclosedCodeMatch = remaining.match(/```([a-zA-Z0-9_\-\+]*)[^\S\r\n]*(?:\r?\n)([\s\S]*)$/);
    if (unclosedCodeMatch) {
      const textBeforeCode = remaining.substring(0, unclosedCodeMatch.index).trim();
      if (textBeforeCode) {
        parts.push({ type: 'text', text: textBeforeCode });
      }
      parts.push({
        type: 'code',
        language: (unclosedCodeMatch[1] || 'code').trim().toLowerCase(),
        code: unclosedCodeMatch[2],
      });
    } else if (remaining.trim()) {
      parts.push({
        type: 'text',
        text: remaining.trim(),
      });
    }
  }

  const hasCode = parts.some((p) => p.type === 'code');
  const hasText = parts.some((p) => p.type === 'text');

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {/* Segmented View Switcher (Only if both Code & Explanation exist) */}
      {hasCode && hasText && (
        <div
          className="nova-segmented-tabs"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            background: '#f1f5f9',
            padding: '3px',
            borderRadius: '8px',
            border: '1px solid #e2e8f0',
            gap: 2,
            width: 'fit-content',
            marginBottom: 2,
          }}
        >
          <button
            type="button"
            onClick={() => setActiveTab('all')}
            style={{
              padding: '4px 11px',
              borderRadius: 6,
              fontSize: '0.74rem',
              fontWeight: activeTab === 'all' ? 700 : 500,
              background: activeTab === 'all' ? '#ffffff' : 'transparent',
              color: activeTab === 'all' ? 'var(--accent-primary, #4f46e5)' : '#64748b',
              border: activeTab === 'all' ? '1px solid #e2e8f0' : 'none',
              cursor: 'pointer',
              boxShadow: activeTab === 'all' ? '0 1px 3px rgba(0,0,0,0.06)' : 'none',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
              transition: 'all 0.15s ease',
            }}
          >
            <span>All Output</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('explanation')}
            style={{
              padding: '4px 11px',
              borderRadius: 6,
              fontSize: '0.74rem',
              fontWeight: activeTab === 'explanation' ? 700 : 500,
              background: activeTab === 'explanation' ? '#ffffff' : 'transparent',
              color: activeTab === 'explanation' ? 'var(--accent-primary, #4f46e5)' : '#64748b',
              border: activeTab === 'explanation' ? '1px solid #e2e8f0' : 'none',
              cursor: 'pointer',
              boxShadow: activeTab === 'explanation' ? '0 1px 3px rgba(0,0,0,0.06)' : 'none',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
              transition: 'all 0.15s ease',
            }}
          >
            <span>Explanation Only</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('code')}
            style={{
              padding: '4px 11px',
              borderRadius: 6,
              fontSize: '0.74rem',
              fontWeight: activeTab === 'code' ? 700 : 500,
              background: activeTab === 'code' ? '#ffffff' : 'transparent',
              color: activeTab === 'code' ? 'var(--accent-primary, #4f46e5)' : '#64748b',
              border: activeTab === 'code' ? '1px solid #e2e8f0' : 'none',
              cursor: 'pointer',
              boxShadow: activeTab === 'code' ? '0 1px 3px rgba(0,0,0,0.06)' : 'none',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
              transition: 'all 0.15s ease',
            }}
          >
            <span>Code Only</span>
          </button>
        </div>
      )}

      {/* Render Parts with High-Contrast Demarcation */}
      {parts.map((part, idx) => {
        if (part.type === 'code') {
          if (activeTab === 'explanation') return null;
          return (
            <div key={idx} style={{ marginTop: 6, marginBottom: 6 }}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  marginBottom: 6,
                  fontSize: '0.72rem',
                  fontWeight: 700,
                  color: 'var(--accent-primary, #4f46e5)',
                  textTransform: 'uppercase',
                  letterSpacing: '0.04em',
                }}
              >
                <Code2 size={13} />
                <span>Code Solution ({part.language.toUpperCase()})</span>
              </div>
              <ClaudeCodeBlock
                code={part.code}
                language={part.language}
                onApplyCode={onApplyCode}
              />
            </div>
          );
        }

        if (activeTab === 'code') return null;
        return (
          <div
            key={idx}
            style={{
              padding: '14px 18px',
              background: '#f8fafc',
              borderRadius: 'var(--radius-sm, 8px)',
              border: '1px solid #e2e8f0',
              marginTop: 4,
              marginBottom: 4,
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                marginBottom: 8,
                paddingBottom: 6,
                borderBottom: '1px solid #e2e8f0',
                fontSize: '0.72rem',
                fontWeight: 700,
                color: '#64748b',
                textTransform: 'uppercase',
                letterSpacing: '0.04em',
              }}
            >
              <FileText size={13} />
              <span>Technical Explanation</span>
            </div>
            <ClaudeTextSection text={part.text} />
          </div>
        );
      })}
    </div>
  );
}

function ClaudeCodeBlock({ code, language, onApplyCode }) {
  const [copied, setCopied] = useState(false);
  const [applied, setApplied] = useState(false);
  const isDiff = language === 'diff';
  const formattedCode = isDiff ? (code || '') : formatCodeSyntax(code || '', language);

  const nonExecutableLangs = ['text', 'txt', 'log', 'logs', 'output', 'console', 'terminal', 'stdout', 'stderr', 'plaintext', 'none', 'error', 'exception'];
  const langKey = (language || '').trim().toLowerCase();
  const isErrorLogContent = /^(TypeError|ValueError|SyntaxError|ReferenceError|AttributeError|KeyError|IndexError|ZeroDivisionError|RuntimeError|Error|Exception|Traceback|\[ERROR\])\b/i.test((code || '').trim());
  const isExecutableCode = !isDiff && !nonExecutableLangs.includes(langKey) && !isErrorLogContent;

  const handleCopy = () => {
    navigator.clipboard.writeText(formattedCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleApply = () => {
    if (onApplyCode) {
      onApplyCode(formattedCode);
      setApplied(true);
      setTimeout(() => setApplied(false), 2500);
    }
  };

  const lines = formattedCode.split('\n');

  return (
    <div
      style={{
        borderRadius: 8,
        overflow: 'hidden',
        border: '1px solid #334155',
        background: '#090d16',
        margin: '6px 0',
        boxShadow: '0 4px 16px rgba(0, 0, 0, 0.25)',
      }}
    >
      {/* Terminal Bar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '8px 14px',
          background: '#0f172a',
          borderBottom: '1px solid #1e293b',
          flexWrap: 'wrap',
          gap: 8,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div style={{ display: 'flex', gap: 5 }}>
            <span style={{ width: 10, height: 10, borderRadius: '50%', background: '#ef4444', opacity: 0.8 }} />
            <span style={{ width: 10, height: 10, borderRadius: '50%', background: '#f59e0b', opacity: 0.8 }} />
            <span style={{ width: 10, height: 10, borderRadius: '50%', background: '#10b981', opacity: 0.8 }} />
          </div>
          <span
            style={{
              fontSize: '0.7rem',
              fontWeight: 800,
              textTransform: 'uppercase',
              letterSpacing: '0.06em',
              color: isDiff ? '#38bdf8' : isExecutableCode ? '#818cf8' : '#94a3b8',
              fontFamily: 'var(--font-mono)',
              background: 'rgba(255, 255, 255, 0.06)',
              padding: '2px 8px',
              borderRadius: 4,
            }}
          >
            {isDiff ? 'DIFF PATCH' : isExecutableCode ? `${(language || 'CODE').toUpperCase()} • SOLUTION` : 'OUTPUT / LOG'}
          </span>
          <span style={{ fontSize: '0.68rem', color: '#64748b', fontFamily: 'var(--font-mono)' }}>
            {lines.length} lines
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          {onApplyCode && isExecutableCode && (
            <button
              type="button"
              onClick={handleApply}
              className="btn btn--primary"
              style={{ padding: '3px 10px', fontSize: '0.72rem', height: 'auto', display: 'inline-flex', alignItems: 'center', gap: 4 }}
            >
              {applied ? <Check size={12} /> : <Zap size={12} />}
              {applied ? 'Applied!' : 'Apply to Editor'}
            </button>
          )}

          <button
            type="button"
            onClick={handleCopy}
            className="btn btn--ghost"
            style={{
              padding: '3px 10px',
              fontSize: '0.72rem',
              height: 'auto',
              color: '#94a3b8',
              borderColor: '#334155',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
            }}
          >
            {copied ? <Check size={12} color="#4ade80" /> : <Copy size={12} />}
            {copied ? 'Copied' : 'Copy'}
          </button>
        </div>
      </div>

      {/* Code Display with Line Numbers & Diff Highlighting */}
      <div
        style={{
          padding: '12px 0',
          fontFamily: "'JetBrains Mono', monospace",
          fontSize: '0.82rem',
          lineHeight: 1.6,
          color: '#f8fafc',
          overflowX: 'auto',
          display: 'flex',
        }}
      >
        {/* Line Numbers Column */}
        <div
          style={{
            userSelect: 'none',
            textAlign: 'right',
            padding: '0 12px 0 16px',
            color: '#475569',
            borderRight: '1px solid #1e293b',
            fontSize: '0.78rem',
            lineHeight: 1.6,
            fontFamily: 'inherit',
          }}
        >
          {lines.map((_, lIdx) => (
            <div key={lIdx}>{lIdx + 1}</div>
          ))}
        </div>

        {/* Code Content Column */}
        <div style={{ flex: 1, padding: '0 16px', overflowX: 'auto' }}>
          {lines.map((line, lIdx) => {
            let bg = 'transparent';
            let color = '#e2e8f0';
            let weight = 400;

            if (isDiff) {
              if (line.startsWith('+') && !line.startsWith('+++')) {
                bg = 'rgba(16, 185, 129, 0.16)';
                color = '#4ade80';
                weight = 600;
              } else if (line.startsWith('-') && !line.startsWith('---')) {
                bg = 'rgba(239, 68, 68, 0.16)';
                color = '#f87171';
                weight = 600;
              } else if (line.startsWith('@@')) {
                bg = 'rgba(56, 189, 248, 0.12)';
                color = '#38bdf8';
                weight = 700;
              } else if (line.startsWith('---') || line.startsWith('+++')) {
                color = '#94a3b8';
                weight = 700;
              }
            }

            return (
              <div
                key={lIdx}
                style={{
                  backgroundColor: bg,
                  color,
                  fontWeight: weight,
                  whiteSpace: 'pre',
                  lineHeight: 1.6,
                }}
              >
                {line || ' '}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function ClaudeTextSection({ text }) {
  if (!text) return null;

  const lines = text.split('\n');
  const blocks = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i++;
      continue;
    }

    // 1. Table (|...|)
    if (trimmed.startsWith('|')) {
      const tableRows = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        tableRows.push(lines[i].trim());
        i++;
      }
      if (tableRows.length > 0) {
        const rawHeaders = tableRows[0].split('|').slice(1, -1);
        const headers = rawHeaders.length > 0
          ? rawHeaders.map((c) => c.trim())
          : tableRows[0].split('|').map((c) => c.trim()).filter(Boolean);
        const rows = [];
        for (let r = 1; r < tableRows.length; r++) {
          const rowLine = tableRows[r];
          if (/^\|(\s*:?-+:?\s*\|)+$/.test(rowLine)) continue;
          const rawCells = rowLine.split('|').slice(1, -1);
          const cells = rawCells.length > 0
            ? rawCells.map((c) => c.trim())
            : rowLine.split('|').map((c) => c.trim()).filter(Boolean);
          if (cells.length > 0) rows.push(cells);
        }
        blocks.push({ type: 'table', headers: headers.length > 0 ? headers : ['Analysis'], rows });
      }
      continue;
    }

    // 2. Horizontal Rules (---, ***, ___)
    if (/^(\*{3,}|-{3,}|_{3,})$/.test(trimmed)) {
      blocks.push({ type: 'hr' });
      i++;
      continue;
    }

    // 3. Headings (#, ##, ###, ####)
    const headingMatch = trimmed.match(/^(#{1,6})\s+(.*)$/);
    if (headingMatch) {
      blocks.push({ type: 'heading', level: headingMatch[1].length, text: headingMatch[2] });
      i++;
      continue;
    }

    // 4. Blockquotes (> ...)
    if (trimmed.startsWith('>')) {
      const quoteLines = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        quoteLines.push(lines[i].trim().replace(/^>\s*/, ''));
        i++;
      }
      blocks.push({ type: 'blockquote', text: quoteLines.join(' ') });
      continue;
    }

    // 5. Unordered List (- , * , + )
    if (/^[\*\-\+]\s+/.test(trimmed)) {
      const items = [];
      while (i < lines.length && /^[\*\-\+]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[\*\-\+]\s+/, ''));
        i++;
      }
      blocks.push({ type: 'ul', items });
      continue;
    }

    // 6. Ordered List (1. , 2. , etc.)
    if (/^[0-9]+\.\s+/.test(trimmed)) {
      const items = [];
      while (i < lines.length && /^[0-9]+\.\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[0-9]+\.\s+/, ''));
        i++;
      }
      blocks.push({ type: 'ol', items });
      continue;
    }

    // 7. Regular Paragraph (collect contiguous text lines)
    const pLines = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !lines[i].trim().startsWith('|') &&
      !/^(\*{3,}|-{3,}|_{3,})$/.test(lines[i].trim()) &&
      !/^(#{1,6})\s+/.test(lines[i].trim()) &&
      !lines[i].trim().startsWith('>') &&
      !/^[\*\-\+]\s+/.test(lines[i].trim()) &&
      !/^[0-9]+\.\s+/.test(lines[i].trim())
    ) {
      pLines.push(lines[i].trim());
      i++;
    }

    // Guaranteed progress: if pLines didn't consume lines[i], consume it now to prevent infinite loops
    if (pLines.length === 0 && i < lines.length) {
      pLines.push(lines[i].trim());
      i++;
    }

    if (pLines.length > 0) {
      blocks.push({ type: 'p', text: pLines.join(' ') });
    }
  }

  return (
    <div style={{ fontSize: '0.86rem', lineHeight: 1.7, color: '#334155' }}>
      {blocks.map((block, idx) => {
        if (block.type === 'heading') {
          if (block.level === 1) {
            return (
              <h1 key={idx} style={{ fontSize: '1.38rem', fontWeight: 800, color: '#0f172a', margin: '22px 0 10px', fontFamily: 'var(--font-heading, sans-serif)', lineHeight: 1.3, letterSpacing: '-0.025em' }}>
                {renderInlineFormatting(block.text)}
              </h1>
            );
          }
          if (block.level === 2) {
            return (
              <h2 key={idx} style={{ fontSize: '1.22rem', fontWeight: 750, color: '#0f172a', margin: '20px 0 8px', fontFamily: 'var(--font-heading, sans-serif)', lineHeight: 1.3, letterSpacing: '-0.02em' }}>
                {renderInlineFormatting(block.text)}
              </h2>
            );
          }
          if (block.level === 3) {
            return (
              <h3 key={idx} style={{ fontSize: '1.08rem', fontWeight: 700, color: '#0f172a', margin: '16px 0 6px', fontFamily: 'var(--font-heading, sans-serif)', lineHeight: 1.35, letterSpacing: '-0.015em' }}>
                {renderInlineFormatting(block.text)}
              </h3>
            );
          }
          return (
            <h4 key={idx} style={{ fontSize: '0.98rem', fontWeight: 700, color: '#0f172a', margin: '14px 0 4px', fontFamily: 'var(--font-heading, sans-serif)', lineHeight: 1.35, letterSpacing: '-0.01em' }}>
              {renderInlineFormatting(block.text)}
            </h4>
          );
        }

        if (block.type === 'p') {
          return (
            <p key={idx} style={{ margin: '8px 0', lineHeight: 1.7, color: '#334155' }}>
              {renderInlineFormatting(block.text)}
            </p>
          );
        }

        if (block.type === 'ul') {
          return (
            <ul key={idx} style={{ margin: '8px 0', paddingLeft: 22, display: 'flex', flexDirection: 'column', gap: 6, listStyleType: 'disc' }}>
              {block.items.map((item, itemIdx) => (
                <li key={itemIdx} style={{ lineHeight: 1.65, color: '#334155' }}>
                  {renderInlineFormatting(item)}
                </li>
              ))}
            </ul>
          );
        }

        if (block.type === 'ol') {
          return (
            <ol key={idx} style={{ margin: '8px 0', paddingLeft: 22, display: 'flex', flexDirection: 'column', gap: 6, listStyleType: 'decimal' }}>
              {block.items.map((item, itemIdx) => (
                <li key={itemIdx} style={{ lineHeight: 1.65, color: '#334155' }}>
                  {renderInlineFormatting(item)}
                </li>
              ))}
            </ol>
          );
        }

        if (block.type === 'blockquote') {
          return (
            <blockquote key={idx} style={{ borderLeft: '3px solid #6366f1', paddingLeft: 14, margin: '10px 0', color: '#64748b', fontStyle: 'italic', background: 'rgba(99, 102, 241, 0.03)', padding: '6px 12px', borderRadius: '0 6px 6px 0' }}>
              {renderInlineFormatting(block.text)}
            </blockquote>
          );
        }

        if (block.type === 'hr') {
          return (
            <hr key={idx} style={{ border: 'none', borderTop: '1px solid var(--border-subtle, #e2e8f0)', margin: '16px 0' }} />
          );
        }

        if (block.type === 'table') {
          return (
            <div
              key={idx}
              style={{
                overflowX: 'auto',
                margin: '14px 0',
                borderRadius: 8,
                border: '1px solid #e2e8f0',
                background: '#ffffff',
                boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
              }}
            >
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem', textAlign: 'left' }}>
                <thead style={{ background: '#f8fafc', borderBottom: '2px solid #e2e8f0' }}>
                  <tr>
                    {block.headers.map((h, hIdx) => (
                      <th
                        key={hIdx}
                        style={{
                          padding: '10px 14px',
                          fontWeight: 700,
                          color: '#0f172a',
                          fontFamily: 'var(--font-title, sans-serif)',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {renderInlineFormatting(h)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {block.rows.map((row, rIdx) => (
                    <tr
                      key={rIdx}
                      style={{
                        borderBottom: rIdx < block.rows.length - 1 ? '1px solid #f1f5f9' : 'none',
                        background: rIdx % 2 === 1 ? '#fcfdfe' : '#ffffff',
                      }}
                    >
                      {row.map((cell, cIdx) => (
                        <td
                          key={cIdx}
                          style={{
                            padding: '9px 14px',
                            color: '#334155',
                            verticalAlign: 'top',
                            lineHeight: 1.5,
                          }}
                        >
                          {renderInlineFormatting(cell)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        }

        return null;
      })}
    </div>
  );
}

function renderInlineFormatting(str) {
  if (!str || typeof str !== 'string') return '';

  // Tokenize regex for inline markdown
  const regex = /(`[^`]+`|\*\*[^*]+?\*\*|__[^_]+?__|\*[^*\n]+?\*|_[^_\n]+?_|~~[^~]+?~~|\[([^\]]+)\]\(([^)]+)\))/g;

  const parts = [];
  let lastIdx = 0;
  let match;

  while ((match = regex.exec(str)) !== null) {
    if (match.index > lastIdx) {
      parts.push(str.substring(lastIdx, match.index));
    }
    const token = match[0];
    const key = `${match.index}_${token.slice(0, 6)}`;

    if (token.startsWith('`') && token.endsWith('`')) {
      parts.push(
        <code
          key={key}
          style={{
            background: '#f1f5f9',
            color: '#0f172a',
            padding: '1.5px 5.5px',
            borderRadius: 4,
            fontSize: '0.86em',
            fontFamily: 'var(--font-mono, monospace)',
            fontWeight: 600,
            border: '1px solid #e2e8f0',
          }}
        >
          {token.slice(1, -1)}
        </code>
      );
    } else if ((token.startsWith('**') && token.endsWith('**')) || (token.startsWith('__') && token.endsWith('__'))) {
      parts.push(
        <strong key={key} style={{ color: '#0f172a', fontWeight: 700 }}>
          {token.slice(2, -2)}
        </strong>
      );
    } else if ((token.startsWith('*') && token.endsWith('*')) || (token.startsWith('_') && token.endsWith('_'))) {
      parts.push(
        <em key={key} style={{ fontStyle: 'italic', color: '#1e293b' }}>
          {token.slice(1, -1)}
        </em>
      );
    } else if (token.startsWith('~~') && token.endsWith('~~')) {
      parts.push(
        <del key={key} style={{ textDecoration: 'line-through', opacity: 0.7 }}>
          {token.slice(2, -2)}
        </del>
      );
    } else if (match[2] && match[3]) {
      parts.push(
        <a
          key={key}
          href={match[3]}
          target="_blank"
          rel="noopener noreferrer"
          style={{ color: '#4f46e5', textDecoration: 'underline', fontWeight: 500 }}
        >
          {match[2]}
        </a>
      );
    } else {
      parts.push(token);
    }
    lastIdx = regex.lastIndex;
  }

  if (lastIdx < str.length) {
    parts.push(str.substring(lastIdx));
  }

  return parts.length > 0 ? parts : str;
}
