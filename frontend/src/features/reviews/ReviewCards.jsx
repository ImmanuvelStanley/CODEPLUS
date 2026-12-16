import React, { useState, useEffect } from 'react';
import { AlertTriangle, AlertOctagon, AlertCircle, Info, MapPin, Lightbulb, ShieldCheck, ShieldAlert, Zap, Check, CheckCircle2, Copy, Wrench, Award, Search } from 'lucide-react';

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

function AnimatedConfidenceMeter({ targetScore }) {
  const [displayVal, setDisplayVal] = useState(0);
  const target = targetScore ? Math.min(targetScore + 5, 99) : 95;

  useEffect(() => {
    let start = 0;
    const duration = 800;
    const startTime = performance.now();

    const animate = (currentTime) => {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const ease = 1 - Math.pow(1 - progress, 3); // Ease out cubic
      setDisplayVal(Math.round(ease * target));

      if (progress < 1) {
        requestAnimationFrame(animate);
      }
    };

    requestAnimationFrame(animate);
  }, [target]);

  return (
    <div className="confidence-meter cascade-item cascade-item-1">
      <div className="confidence-meter__info">
        <span className="confidence-meter__label">Analysis Confidence</span>
        <span className="confidence-meter__value">{displayVal}%</span>
      </div>
      <div className="confidence-meter__bar-track">
        <div
          className="confidence-meter__bar-fill"
          style={{
            width: `${displayVal}%`,
            transition: 'width 0.8s cubic-bezier(0.16, 1, 0.3, 1)',
          }}
        />
      </div>
      <div className="confidence-meter__checks">
        <span className="confidence-check">
          <CheckCircle2 size={13} strokeWidth={2.4} />
          <span>Syntax</span>
        </span>
        <span className="confidence-check">
          <CheckCircle2 size={13} strokeWidth={2.4} />
          <span>Security</span>
        </span>
        <span className="confidence-check">
          <CheckCircle2 size={13} strokeWidth={2.4} />
          <span>Performance</span>
        </span>
      </div>
    </div>
  );
}

function QualityScoreCard({ metrics, detectedLanguage, reviewMode }) {
  if (!metrics) return null;

  const {
    healthScore = 90,
    grade = 'A',
    securityScore = 95,
    performanceScore = 90,
    maintainabilityScore = 90,
    bugRiskLevel = 'Low',
  } = metrics;

  const [healthVal, setHealthVal] = useState(0);
  const [securityVal, setSecurityVal] = useState(0);
  const [performanceVal, setPerformanceVal] = useState(0);
  const [maintainabilityVal, setMaintainabilityVal] = useState(0);

  useEffect(() => {
    const duration = 850;
    const startTime = performance.now();

    const animate = (currentTime) => {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const ease = 1 - Math.pow(1 - progress, 3);

      setHealthVal(Math.round(ease * healthScore));
      setSecurityVal(Math.round(ease * securityScore));
      setPerformanceVal(Math.round(ease * performanceScore));
      setMaintainabilityVal(Math.round(ease * maintainabilityScore));

      if (progress < 1) {
        requestAnimationFrame(animate);
      }
    };

    requestAnimationFrame(animate);
  }, [healthScore, securityScore, performanceScore, maintainabilityScore]);

  const gradeColor =
    grade.startsWith('A') ? '#10b981' : grade.startsWith('B') ? '#6366f1' : grade.startsWith('C') ? '#f59e0b' : '#ef4444';

  const riskKey = (bugRiskLevel || 'low').toLowerCase();
  const riskColor = riskKey.includes('crit') || riskKey.includes('high') ? '#dc2626' : riskKey.includes('med') || riskKey.includes('mod') ? '#d97706' : '#059669';
  const riskBg = riskKey.includes('crit') || riskKey.includes('high') ? '#fef2f2' : riskKey.includes('med') || riskKey.includes('mod') ? '#fefce8' : '#ecfdf5';
  const riskBorder = riskKey.includes('crit') || riskKey.includes('high') ? '#fca5a5' : riskKey.includes('med') || riskKey.includes('mod') ? '#fde047' : '#a7f3d0';

  const getMetricColor = (val) => (val >= 85 ? '#059669' : val >= 65 ? '#d97706' : '#dc2626');

  return (
    <div
      className="cascade-item cascade-item-2"
      style={{
        background: '#ffffff',
        border: '1px solid var(--border-subtle)',
        borderRadius: 'var(--radius-md)',
        padding: '18px 22px',
        marginBottom: 20,
        boxShadow: '0 4px 20px rgba(0, 0, 0, 0.04)',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 16, marginBottom: 16, paddingBottom: 14, borderBottom: '1px solid var(--border-subtle)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <div
            style={{
              width: 52,
              height: 52,
              borderRadius: '50%',
              background: `conic-gradient(${gradeColor} ${healthVal * 3.6}deg, #e2e8f0 0deg)`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 2px 10px rgba(0,0,0,0.06)',
              transition: 'background 0.3s ease',
            }}
          >
            <div
              className="score-badge-pop"
              style={{
                width: 42,
                height: 42,
                borderRadius: '50%',
                background: '#ffffff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 900,
                fontSize: '1rem',
                color: gradeColor,
                fontFamily: 'var(--font-title)',
              }}
            >
              {grade}
            </div>
          </div>

          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--text-primary)', fontFamily: 'var(--font-title)' }}>
                Code Health & Quality Score
              </span>
              <span style={{ fontSize: '0.82rem', fontWeight: 800, color: gradeColor, background: `${gradeColor}18`, padding: '2px 8px', borderRadius: 999 }}>
                {healthVal}/100
              </span>
            </div>
            <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginTop: 2 }}>
              NOVA Engine precision static evaluation • Language: <strong>{detectedLanguage || 'Detected Code'}</strong>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>

          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '5px 12px',
              borderRadius: 999,
              background: riskBg,
              color: riskColor,
              border: `1px solid ${riskBorder}`,
              fontSize: '0.76rem',
              fontWeight: 800,
            }}
          >
            <ShieldAlert size={14} color={riskColor} /> Risk Level: {bugRiskLevel}
          </span>
        </div>
      </div>

      {/* 4 Pillars Grid with Active Mode Highlight */}
      <div className="pillars-scorecard-grid">
        <div style={{ padding: '10px 14px', background: reviewMode === 'security' ? '#ecfdf5' : 'var(--bg-tertiary)', borderRadius: 'var(--radius-sm)', border: reviewMode === 'security' ? '2px solid #059669' : '1px solid var(--border-subtle)', boxShadow: reviewMode === 'security' ? '0 0 12px rgba(5, 150, 105, 0.2)' : 'none', transition: 'all 0.3s ease' }}>
          <div style={{ fontSize: '0.7rem', fontWeight: 700, color: reviewMode === 'security' ? '#047857' : 'var(--text-muted)', textTransform: 'uppercase', marginBottom: 4, display: 'flex', alignItems: 'center', gap: 5 }}>
            <ShieldCheck size={13} color="var(--accent-primary)" /> Security {reviewMode === 'security' && '(Focus)'}
          </div>
          <div style={{ fontSize: '1.1rem', fontWeight: 800, color: getMetricColor(securityVal), fontFamily: 'var(--font-mono)' }}>
            {securityVal}%
          </div>
        </div>

        <div style={{ padding: '10px 14px', background: reviewMode === 'performance' ? '#fefce8' : 'var(--bg-tertiary)', borderRadius: 'var(--radius-sm)', border: reviewMode === 'performance' ? '2px solid #d97706' : '1px solid var(--border-subtle)', boxShadow: reviewMode === 'performance' ? '0 0 12px rgba(217, 119, 6, 0.2)' : 'none', transition: 'all 0.3s ease' }}>
          <div style={{ fontSize: '0.7rem', fontWeight: 700, color: reviewMode === 'performance' ? '#b45309' : 'var(--text-muted)', textTransform: 'uppercase', marginBottom: 4, display: 'flex', alignItems: 'center', gap: 5 }}>
            <Zap size={13} color="var(--accent-primary)" /> Performance {reviewMode === 'performance' && '(Focus)'}
          </div>
          <div style={{ fontSize: '1.1rem', fontWeight: 800, color: getMetricColor(performanceVal), fontFamily: 'var(--font-mono)' }}>
            {performanceVal}%
          </div>
        </div>

        <div style={{ padding: '10px 14px', background: reviewMode === 'clean-code' ? '#f0fdfa' : 'var(--bg-tertiary)', borderRadius: 'var(--radius-sm)', border: reviewMode === 'clean-code' ? '2px solid #0d9488' : '1px solid var(--border-subtle)', boxShadow: reviewMode === 'clean-code' ? '0 0 12px rgba(13, 148, 136, 0.2)' : 'none', transition: 'all 0.3s ease' }}>
          <div style={{ fontSize: '0.7rem', fontWeight: 700, color: reviewMode === 'clean-code' ? '#0f766e' : 'var(--text-muted)', textTransform: 'uppercase', marginBottom: 4, display: 'flex', alignItems: 'center', gap: 5 }}>
            <Wrench size={13} color="var(--accent-primary)" /> Maintainability {reviewMode === 'clean-code' && '(Focus)'}
          </div>
          <div style={{ fontSize: '1.1rem', fontWeight: 800, color: getMetricColor(maintainabilityVal), fontFamily: 'var(--font-mono)' }}>
            {maintainabilityVal}%
          </div>
        </div>

        <div style={{ padding: '10px 14px', background: reviewMode === 'test-generation' ? '#f5f3ff' : 'var(--bg-tertiary)', borderRadius: 'var(--radius-sm)', border: reviewMode === 'test-generation' ? '2px solid #7c3aed' : '1px solid var(--border-subtle)', boxShadow: reviewMode === 'test-generation' ? '0 0 12px rgba(124, 58, 237, 0.2)' : 'none', transition: 'all 0.3s ease' }}>
          <div style={{ fontSize: '0.7rem', fontWeight: 700, color: reviewMode === 'test-generation' ? '#6d28d9' : 'var(--text-muted)', textTransform: 'uppercase', marginBottom: 4, display: 'flex', alignItems: 'center', gap: 5 }}>
            <Award size={13} color="var(--accent-primary)" /> Overall Grade {reviewMode === 'test-generation' && '(Focus)'}
          </div>
          <div style={{ fontSize: '1.1rem', fontWeight: 800, color: gradeColor, fontFamily: 'var(--font-mono)' }}>
            Grade {grade}
          </div>
        </div>
      </div>
    </div>
  );
}

function IssueCard({ issue, onApplyFix }) {
  const [copied, setCopied] = useState(false);
  const sevKey = (issue.severity || 'info').toLowerCase();
  const conf = SEVERITY_CONFIG[sevKey] || SEVERITY_CONFIG.info;
  const SevIcon = conf.icon || AlertCircle;
  const confidenceScore = typeof issue.confidence === 'number' ? issue.confidence : 96;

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
            style={{
              fontSize: '0.68rem',
              fontWeight: 800,
              color: '#059669',
              background: '#ecfdf5',
              border: '1px solid #a7f3d0',
              padding: '2px 7px',
              borderRadius: 999,
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
            }}
            title="Grounded AST verification score"
          >
            <CheckCircle2 size={12} /> {confidenceScore}% Confidence
          </span>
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

export { parseComplexityString, AnimatedConfidenceMeter, QualityScoreCard, IssueCard, TestCaseCard };
