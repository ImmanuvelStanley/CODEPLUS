import React, { useState, useRef, useEffect } from 'react';
import { Download, Copy, Check, FileDiff, FileText, Code2, Database, Share2 } from 'lucide-react';
import ShareReviewModal from './ShareReviewModal';

/**
 * Generates standard Unified Diff format between original and refactored code.
 */
function createUnifiedDiff(originalStr = '', refactoredStr = '', fileName = 'code') {
  const origLines = (originalStr || '').split('\n');
  const refacLines = (refactoredStr || '').split('\n');

  const n = origLines.length;
  const m = refacLines.length;

  // Bound memory for large files by falling back to one replacement hunk.
  if (n * m > 2_000_000) {
    return [
      `--- a/${fileName}`, `+++ b/${fileName}`, `@@ -1,${n} +1,${m} @@`,
      ...origLines.map(line => '-' + line), ...refacLines.map(line => '+' + line), '',
    ].join('\n');
  }
  // LCS (Longest Common Subsequence) DP Matrix
  const dp = Array.from({ length: n + 1 }, () => new Uint32Array(m + 1));
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < m; j++) {
      if (origLines[i] === refacLines[j]) {
        dp[i + 1][j + 1] = dp[i][j] + 1;
      } else {
        dp[i + 1][j + 1] = Math.max(dp[i + 1][j], dp[i][j + 1]);
      }
    }
  }

  // Backtrack to assemble diff operations
  let i = n;
  let j = m;
  const diffOps = [];
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && origLines[i - 1] === refacLines[j - 1]) {
      diffOps.push({ type: 'same', text: origLines[i - 1] });
      i--;
      j--;
    } else if (j > 0 && (i === 0 || dp[i][j - 1] >= dp[i - 1][j])) {
      diffOps.push({ type: 'add', text: refacLines[j - 1] });
      j--;
    } else if (i > 0 && (j === 0 || dp[i][j - 1] < dp[i - 1][j])) {
      diffOps.push({ type: 'del', text: origLines[i - 1] });
      i--;
    }
  }
  diffOps.reverse();

  const header = `--- a/${fileName}\n+++ b/${fileName}\n@@ -1,${n} +1,${m} @@\n`;
  const diffBody = diffOps
    .map((op) => {
      if (op.type === 'add') return `+${op.text}`;
      if (op.type === 'del') return `-${op.text}`;
      return ` ${op.text}`;
    })
    .join('\n');

  return header + diffBody + '\n';
}

export default function ExportOptions({ result, code, language, reviewMode }) {
  const [isOpen, setIsOpen] = useState(false);
  const [copiedKey, setCopiedKey] = useState('');
  const [showShareModal, setShowShareModal] = useState(false);
  const menuRef = useRef(null);

  // Close menu on outside click
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    if (isOpen) document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  if (!result) return null;

  const originalCode = code || '';
  const refactoredCode = result.refactoredCode || code || '';
  const diffText = () => createUnifiedDiff(originalCode, refactoredCode, `solution.${language || 'txt'}`);

  const triggerCopy = async (text, key) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(''), 2000);
      setIsOpen(false);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(''), 2000);
      setIsOpen(false);
    }
  };

  const generateMarkdown = () => {
    const md = [
      `# AI Code Review Report`,
      `**Language:** ${result.detectedLanguage || language}`,
      `**Date:** ${new Date().toLocaleString()}`,
      '',
      `## Summary`,
      result.summary,
      '',
      `## Issues Found (${result.issues?.length || 0})`,
      ...(result.issues || []).map(
        (issue, i) =>
          `### ${i + 1}. [${issue.severity?.toUpperCase() || 'INFO'}] ${issue.title}\n${issue.description}\n\n**Suggestion:** ${issue.suggestion || 'N/A'}`
      ),
      '',
      `## Complexity Analysis`,
      `- **Time Complexity:** ${result.complexity?.time || 'N/A'} ${result.complexity?.timeExplanation ? `(${result.complexity.timeExplanation})` : ''}`,
      `- **Space Complexity:** ${result.complexity?.space || 'N/A'} ${result.complexity?.spaceExplanation ? `(${result.complexity.spaceExplanation})` : ''}`,
      '',
      `## Code Comparison Diff`,
      '```diff',
      diffText(),
      '```',
      '',
      `## Refactored Code`,
      '```' + (result.detectedLanguage || language),
      refactoredCode,
      '```',
    ].join('\n');
    return md;
  };

  const handleExportMarkdown = () => {
    const md = generateMarkdown();
    const blob = new Blob([md], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `code-review-${language}-${Date.now()}.md`;
    a.click();
    URL.revokeObjectURL(url);
    setIsOpen(false);
  };

  const handleExportDiff = () => {
    const blob = new Blob([diffText()], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `code-diff-${language}-${Date.now()}.diff`;
    a.click();
    URL.revokeObjectURL(url);
    setIsOpen(false);
  };

  const handleCopyDiff = () => {
    triggerCopy(diffText(), 'diff');
  };

  const handleCopyRefactored = () => {
    triggerCopy(refactoredCode, 'refactored');
  };

  const handleCopyJSON = () => {
    triggerCopy(JSON.stringify(result, null, 2), 'json');
  };

  return (
    <div className="export-menu" ref={menuRef}>
      <button
        className="btn btn--secondary"
        onClick={() => setIsOpen(!isOpen)}
        title="Export Report, Diff, or Code"
      >
        {copiedKey ? <Check size={16} color="var(--success)" /> : <Download size={16} />}
        {copiedKey ? 'Copied!' : 'Export'}
      </button>

      {isOpen && (
        <div className="export-dropdown" style={{ minWidth: 240 }}>
          <div style={{ padding: '6px 12px 4px', fontSize: '0.7rem', fontWeight: 800, textTransform: 'uppercase', color: 'var(--text-muted)', letterSpacing: '0.05em' }}>
            Download Files
          </div>

          <button className="export-dropdown__item" onClick={handleExportMarkdown}>
            <FileText size={15} color="var(--accent-primary)" />
            Download Markdown Report (.md)
          </button>

          <button className="export-dropdown__item" onClick={handleExportDiff}>
            <FileDiff size={15} color="#059669" />
            Download Unified Diff (.diff)
          </button>

          <div style={{ height: 1, background: 'var(--border-subtle)', margin: '6px 0' }} />

          <div style={{ padding: '4px 12px 4px', fontSize: '0.7rem', fontWeight: 800, textTransform: 'uppercase', color: 'var(--text-muted)', letterSpacing: '0.05em' }}>
            Copy to Clipboard
          </div>

          <button className="export-dropdown__item" onClick={handleCopyDiff}>
            <Copy size={15} />
            Copy Unified Diff Patch
          </button>

          <button className="export-dropdown__item" onClick={handleCopyRefactored}>
            <Code2 size={15} />
            Copy Refactored Code
          </button>

          <button className="export-dropdown__item" onClick={handleCopyJSON}>
            <Database size={15} />
            Copy Raw JSON
          </button>

          <div style={{ height: 1, background: 'var(--border-subtle)', margin: '6px 0' }} />

          <button
            className="export-dropdown__item"
            onClick={() => {
              setIsOpen(false);
              setShowShareModal(true);
            }}
          >
            <Share2 size={15} color="var(--accent-primary)" />
            Share Review Permalink
          </button>
        </div>
      )}

      <ShareReviewModal
        isOpen={showShareModal}
        onClose={() => setShowShareModal(false)}
        code={code}
        language={language}
        reviewMode={reviewMode || 'general'}
        result={result}
      />
    </div>
  );
}
