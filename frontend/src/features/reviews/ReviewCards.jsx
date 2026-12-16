import React, { useState } from 'react';
import { AlertTriangle, AlertOctagon, AlertCircle, Info, MapPin, Lightbulb, Check, Copy, Search } from 'lucide-react';

const SEVERITY_CONFIG = {
  critical: {
    label: 'Critical',
    icon: AlertOctagon,
    color: '#dc2626',
    bg: '#fef2f2',
    border: '#fca5a5',
  },
  high: {
    label: 'High',
    icon: AlertTriangle,
    color: '#ea580c',
    bg: '#fff7ed',
    border: '#fdba74',
  },
  medium: {
    label: 'Medium',
    icon: AlertCircle,
    color: '#d97706',
    bg: '#fefce8',
    border: '#fde047',
  },
  low: {
    label: 'Low',
    icon: Info,
    color: '#059669',
    bg: '#f0fdf4',
    border: '#86efac',
  },
  info: {
    label: 'Info',
    icon: Info,
    color: '#2563eb',
    bg: '#eff6ff',
    border: '#93c5fd',
  },
};

function parseComplexityString(val = '') {
  if (!val || typeof val !== 'string') return { notation: 'O(1)', details: '' };
  const str = val.trim();
  const match = str.match(/^(O\([^)]+\)|Θ\([^)]+\)|Ω\([^)]+\))\s*(?:[-:–—]\s*)?(.*)$/i);
  if (match) {
    return {
      notation: match[1],
      details: match[2]?.trim() || '',
    };
  }
  return { notation: str, details: '' };
}

function QualityScoreCard({ metrics }) {
  if (!metrics) return null;
  const scores = [
    ['Overall', metrics.healthScore],
    ['Security', metrics.securityScore],
    ['Performance', metrics.performanceScore],
    ['Maintainability', metrics.maintainabilityScore],
  ].filter(([, value]) => Number.isFinite(value));
  if (!scores.length) return null;

  return (
    <section className="score-report">
      <div className="score-heading">
        <h3>Estimated scores</h3>
        {metrics.grade && <span>Grade {metrics.grade}</span>}
        {metrics.bugRiskLevel && <span>Bug risk · {metrics.bugRiskLevel}</span>}
      </div>
      <div className="score-grid">
        {scores.map(([name, score]) => (
          <div key={name}>
            <span>{name}</span>
            <strong>{Math.round(score)}<small> / 100</small></strong>
            <progress max="100" value={score} aria-label={name} />
          </div>
        ))}
      </div>
    </section>
  );
}

function IssueCard({ issue, onApplyFix }) {
  const [copied, setCopied] = useState(false);
  const sevKey = (issue.severity || 'info').toLowerCase();
  const conf = SEVERITY_CONFIG[sevKey] || SEVERITY_CONFIG.info;
  const SevIcon = conf.icon || AlertCircle;

  const handleCopySuggestion = () => {
    if (issue.suggestion) {
      navigator.clipboard.writeText(issue.suggestion);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className={`issue-card issue-card--${sevKey}`}>
      <div className="issue-card__header">
        <span className="issue-card__title">{issue.title}</span>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          <span
            className={`issue-card__severity issue-card__severity--${sevKey}`}
            style={{
              background: conf.bg,
              color: conf.color,
              border: `1px solid ${conf.border}`,
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
              fontWeight: 800,
              fontSize: '0.72rem',
              padding: '3px 10px',
              borderRadius: 999,
            }}
          >
            <SevIcon size={12} />
            <span>{conf.label.toUpperCase()}</span>
          </span>
        </div>
      </div>
      <p className="issue-card__desc">{issue.description}</p>

      {issue.evidence && (
        <div style={{ padding: '6px 10px', background: '#fff1f2', border: '1px solid #fecdd3', borderRadius: 6, fontSize: '0.76rem', color: '#9f1239', marginBottom: 8, fontFamily: 'var(--font-mono)', display: 'flex', alignItems: 'center', gap: 6 }}>
          <Search size={13} color="#9f1239" style={{ flexShrink: 0 }} />
          <span><strong>Evidence:</strong> {issue.evidence}</span>
        </div>
      )}

      {issue.lineHint && (
        <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 4 }}>
          <MapPin size={12} /> {issue.lineHint}
        </p>
      )}
      {issue.suggestion && (
        <div className="issue-card__suggestion" style={{ position: 'relative' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
            <div style={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: 4, fontSize: '0.75rem', color: 'var(--text-muted)' }}>
              <Lightbulb size={12} color="var(--accent-primary)" /> Fix Suggestion
            </div>
            <button
              type="button"
              className="btn btn--ghost"
              onClick={handleCopySuggestion}
              style={{ padding: '2px 8px', fontSize: '0.7rem', height: 'auto' }}
              title="Copy suggestion snippet"
            >
              {copied ? <Check size={12} color="var(--success)" /> : <Copy size={12} />}
              {copied ? 'Copied' : 'Copy'}
            </button>
          </div>
          <div>{issue.suggestion}</div>
        </div>
      )}
    </div>
  );
}

function TestCaseCard({ testCase, index }) {
  return (
    <div className="test-card">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
        <span style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-primary)' }}>
          Test #{index + 1}: {testCase.name}
        </span>
      </div>
      <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: 10 }}>
        {testCase.description}
      </p>
      {testCase.code && (
        <pre
          style={{
            padding: 12,
            background: 'var(--bg-tertiary)',
            border: '1px solid var(--border-subtle)',
            borderRadius: 'var(--radius-sm)',
            fontSize: '0.78rem',
            fontFamily: 'var(--font-mono)',
            overflowX: 'auto',
            lineHeight: 1.5,
            color: 'var(--text-primary)',
          }}
        >
          <code>{testCase.code}</code>
        </pre>
      )}
    </div>
  );
}

export { parseComplexityString, QualityScoreCard, IssueCard, TestCaseCard };
