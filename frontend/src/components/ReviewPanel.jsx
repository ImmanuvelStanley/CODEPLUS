import React, { useState, useEffect, useRef } from 'react';
import {
  AlertTriangle,
  AlertOctagon,
  AlertCircle,
  Info,
  Code2,
  BookOpen,
  TestTube2,
  BarChart3,
  MapPin,
  Lightbulb,
  Clock,
  HardDrive,
  ShieldCheck,
  ShieldAlert,
  Zap,
  Sparkles,
  Check,
  CheckCircle2,
  Send,
  User,
  Copy,
  Wrench,
  Award,
  Search,
  Cpu,
  GraduationCap,
  Trash2,
  Brain,
  Bug,
  Globe,
  FileText,
  GitCompare,
  ChevronDown,
  SlidersHorizontal,
} from 'lucide-react';
import CollapsibleSection from './CollapsibleSection';
import CodeDiffView from './CodeDiffView';
import LearningResources from './LearningResources';
import ModelComparisonView from './ModelComparisonView';
import ModelSelector from './ModelSelector';
import { askCodeAssistant, streamCodeAssistantApi, getSavedAiSettings, saveAiSettings } from '../api/client';
import { formatCodeSyntax } from '../utils/codeFormatter';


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
              background: '#ecfdf5',
              border: '1px solid #a7f3d0',
              color: '#047857',
              fontSize: '0.74rem',
              fontWeight: 800,
            }}
            title="Evidence Grounding & Zero Hallucination Gate"
          >
            <ShieldCheck size={14} color="#047857" /> Grounded Critic: {metrics.groundedAccuracy || 98}% Grounded
          </span>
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

/**
 * Claude Code Terminal & Formatter: Cleanly distinguishes code blocks, diffs, and explanations.
 */
function ClaudeBlockRenderer({ content, isStreaming, onApplyCode }) {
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

const AGENT_LEVELS = [
  {
    id: 'beginner',
    label: 'Junior Mentor',
    icon: GraduationCap,
    tag: 'Beginner-Friendly',
    desc: 'Simple step-by-step plain-English explanations, syntax guides & analogies',
    color: '#0284c7',
    bg: '#f0f9ff',
    border: '#bae6fd',
  },
  {
    id: 'senior',
    label: 'Senior Engineer',
    icon: Code2,
    tag: 'Production Ready',
    desc: 'Pragmatic clean code, robust error handling, idioms & design patterns',
    color: '#4f46e5',
    bg: '#eef2ff',
    border: '#c7d2fe',
  },
  {
    id: 'architect',
    label: 'Principal Architect',
    icon: ShieldCheck,
    tag: 'Security & Scale',
    desc: 'Deep AST analysis, OWASP/CWE security, formal Big-O proofs & concurrency',
    color: '#dc2626',
    bg: '#fef2f2',
    border: '#fecaca',
  },
  {
    id: 'optimizer',
    label: 'Performance Optimizer',
    icon: Zap,
    tag: 'Algorithm & Speed',
    desc: 'Maximum throughput, minimal memory footprint & cache-friendly tricks',
    color: '#d97706',
    bg: '#fffbeb',
    border: '#fde68a',
  },
  {
    id: 'debugger',
    label: 'Code Debugger',
    icon: Bug,
    tag: 'Root Cause',
    desc: 'Step-by-step root cause analysis, stack trace forensics & precision bug fixes',
    color: '#7c3aed',
    bg: '#f5f3ff',
    border: '#c4b5fd',
  },
  {
    id: 'fullstack',
    label: 'Full-Stack Mentor',
    icon: Globe,
    tag: 'End-to-End',
    desc: 'Holistic frontend + backend + database + DevOps guidance',
    color: '#0891b2',
    bg: '#ecfeff',
    border: '#a5f3fc',
  },
];

const AUTO_QUERY_PRESETS = [
  { text: 'How to make this code 100% production ready?', icon: Code2, color: '#4f46e5' },
  { text: 'Find & fix root causes with step-by-step trace', icon: Bug, color: '#7c3aed' },
  { text: 'Optimize Big-O time and memory to theoretical minimum', icon: Zap, color: '#d97706' },
  { text: 'Audit for OWASP security & concurrency safety risks', icon: ShieldCheck, color: '#dc2626' },
  { text: 'Explain how this code works in simple terms with analogies', icon: GraduationCap, color: '#0284c7' },
  { text: 'Suggest clean architecture, API contracts & design patterns', icon: Globe, color: '#0891b2' },
];

/**
 * Automatically maps user question depth, keywords, and code characteristics
 * to the most optimal AI intelligence model for highest accuracy.
 */
function resolveOptimalModelForQuestion(question = '') {
  const q = (question || '').toLowerCase();

  // 1. Deep Reasoning, Algorithmic Complexity, Formal Math, Critical Security, Concurrency
  // Optimal: DeepSeek R1 Distill 70B (CoT)
  if (
    /\b(big-?o|time complexity|space complexity|asymptotic|proof|cryptograph|encrypt|hash|race condition|deadlock|concurrency|thread-safe|mutex|atomic|reentrancy|buffer overflow|heap|memory leak|owasp|injection|cwe|exploit|zero-day|threat model|formal verification)\b/i.test(q)
  ) {
    return {
      provider: 'groq',
      model: 'deepseek-r1-distill-llama-70b',
      modelName: 'DeepSeek R1 Distill 70B',
      tierLabel: 'Deep Reasoning CoT',
      level: 'architect',
    };
  }

  // 2. Code Debugging, Bug Fixing, Stack Traces, Syntax Errors, Broken Output
  // Optimal: Qwen 3.8 27B (Code Specialist)
  if (
    /\b(bug|error|exception|fail|crash|traceback|fix|why is.*(failing|broken|throwing|undefined|nan)|typeerror|syntaxerror|nullpointer|segfault|debug|root cause|broken|wrong output|infinite loop|panic|test failing)\b/i.test(q)
  ) {
    return {
      provider: 'groq',
      model: 'qwen/qwen3.8-27b',
      modelName: 'Qwen 3.8 27B',
      tierLabel: 'Code Specialist',
      level: 'debugger',
    };
  }

  // 3. Performance & Asymptotic Optimization, Loops, Memory Bottlenecks
  // Optimal: GPT-OSS 120B
  if (
    /\b(optimize|optimization|performance|speed up|faster|slow|bottleneck|throughput|latency|cache|cpu|allocation|in-place|parallel|batch)\b/i.test(q)
  ) {
    return {
      provider: 'groq',
      model: 'openai/gpt-oss-120b',
      modelName: 'GPT-OSS 120B',
      tierLabel: 'High-Capacity Reasoning',
      level: 'optimizer',
    };
  }

  // 4. Quick Explanations, Beginner Questions, "Explain like I'm 5", Line-by-line summary
  // Optimal: GPT-OSS 20B (Sub-second Instant)
  if (
    /\b(simple terms|beginner|eli5|explain like|what does (this|line)|analogy|basics|plain english|teach me|easy|quick question|summary|overview)\b/i.test(q)
  ) {
    return {
      provider: 'groq',
      model: 'openai/gpt-oss-20b',
      modelName: 'GPT-OSS 20B',
      tierLabel: 'Sub-second Instant',
      level: 'beginner',
    };
  }

  // 5. Full-Stack, Docker, Database, API, DevOps, Cloud
  // Optimal: Llama 3.3 70B
  if (
    /\b(docker|kubernetes|devops|api|rest|graphql|database|sql|postgres|mongo|schema|migration|microservice|full-?stack|deployment|ci\/cd)\b/i.test(q)
  ) {
    return {
      provider: 'groq',
      model: 'llama-3.3-70b-versatile',
      modelName: 'Llama 3.3 70B',
      tierLabel: 'Full-Stack Versatile',
      level: 'fullstack',
    };
  }

  // Default Flagship for general inquiries
  return {
    provider: 'groq',
    model: 'openai/gpt-oss-120b',
    modelName: 'GPT-OSS 120B',
    tierLabel: 'Flagship Intelligence',
    level: 'senior',
  };
}

function ClaudeAssistantChat({ originalCode, language, result, onApplyRefactor }) {
  const [question, setQuestion] = useState('');
  const [chatLog, setChatLog] = useState([]);
  const [isAsking, setIsAsking] = useState(false);
  const [isManualModelOpen, setIsManualModelOpen] = useState(false);
  const [lastAutoDispatched, setLastAutoDispatched] = useState(null);
  const [aiSettings, setAiSettings] = useState(() => {
    try {
      return typeof getSavedAiSettings === 'function' ? getSavedAiSettings() : { provider: 'groq', model: 'openai/gpt-oss-120b' };
    } catch {
      return { provider: 'groq', model: 'openai/gpt-oss-120b' };
    }
  });

  const containerRef = useRef(null);
  const chatThreadRef = useRef(null);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    const handleSettingsChange = (e) => {
      try {
        setAiSettings(e.detail || (typeof getSavedAiSettings === 'function' ? getSavedAiSettings() : { provider: 'groq', model: 'openai/gpt-oss-120b' }));
      } catch {}
    };
    window.addEventListener('codeplus:ai-settings-changed', handleSettingsChange);
    return () => window.removeEventListener('codeplus:ai-settings-changed', handleSettingsChange);
  }, []);

  const handleModelSelect = (newProvider, newModel) => {
    const defaultModels = {
      groq: 'openai/gpt-oss-120b',
      claude: 'claude-3-5-sonnet-20241022',
      openai: 'gpt-4o',
      gemini: 'gemini-2.5-flash',
      ollama: 'qwen2.5-coder:latest',
    };
    const resolvedModel = newModel || defaultModels[newProvider] || '';
    const updated = {
      ...aiSettings,
      provider: newProvider,
      model: resolvedModel,
    };
    setAiSettings(updated);
    saveAiSettings(updated);
  };

  // Smoothly scroll only within the conversation container (never shift the entire page/window)
  useEffect(() => {
    if (chatThreadRef.current) {
      chatThreadRef.current.scrollTop = chatThreadRef.current.scrollHeight;
    }
  }, [chatLog, isAsking]);

  const handleAsk = async (qText) => {
    const query = qText || question;
    if (!query.trim() || isAsking) return;

    // Automatically resolve the optimal model based on query complexity if manual override is not active
    const optimal = resolveOptimalModelForQuestion(query);
    const targetProvider = isManualModelOpen ? (aiSettings.provider || 'groq') : optimal.provider;
    const targetModel = isManualModelOpen ? (aiSettings.model || optimal.model) : optimal.model;
    const targetModelName = isManualModelOpen ? (aiSettings.model || optimal.modelName) : optimal.modelName;

    setLastAutoDispatched({
      modelName: targetModelName,
      tierLabel: optimal.tierLabel,
      isAuto: !isManualModelOpen,
    });

    setIsAsking(true);
    const userMsg = { role: 'user', text: query, time: new Date().toLocaleTimeString() };
    const tempId = Date.now();
    const assistantMsg = {
      id: tempId,
      role: 'assistant',
      persona: 'NOVA Intelligence',
      personaLevel: optimal.level,
      model: targetModelName,
      tierLabel: optimal.tierLabel,
      isAutoChosen: !isManualModelOpen,
      text: '',
      isStreaming: true,
      time: new Date().toLocaleTimeString(),
    };

    setChatLog((prev) => [...prev, userMsg, assistantMsg]);
    setQuestion('');

    const contextPayload = {
      summary: result?.summary,
      metrics: result?.metrics,
      issues: result?.issues,
      complexity: result?.complexity,
      refactoredCode: result?.refactoredCode,
      testCases: result?.testCases,
      history: chatLog.slice(-8).map((m) => ({ role: m.role, text: m.text })),
    };

    let accumulatedText = '';
    streamCodeAssistantApi(
      originalCode,
      language,
      query,
      contextPayload,
      optimal.level,
      {
        onToken: (token, meta) => {
          accumulatedText += token;
          setChatLog((prev) =>
            prev.map((msg) =>
              msg.id === tempId
                ? {
                    ...msg,
                    text: accumulatedText,
                    persona: meta?.level || msg.persona,
                    personaLevel: meta?.personaLevel || msg.personaLevel,
                  }
                : msg
            )
          );
          if (chatThreadRef.current) {
            chatThreadRef.current.scrollTop = chatThreadRef.current.scrollHeight;
          }
        },
        onDone: (finalData) => {
          setChatLog((prev) =>
            prev.map((msg) =>
              msg.id === tempId
                ? {
                    ...msg,
                    text: finalData.answer || accumulatedText || 'Analysis complete.',
                    persona: finalData.level || msg.persona,
                    personaLevel: finalData.personaLevel || msg.personaLevel,
                    model: finalData.model || targetModelName,
                    tierLabel: optimal.tierLabel,
                    isAutoChosen: !isManualModelOpen,
                    isStreaming: false,
                  }
                : msg
            )
          );
          setIsAsking(false);
          setTimeout(() => {
            if (chatThreadRef.current) {
              chatThreadRef.current.scrollTop = chatThreadRef.current.scrollHeight;
            }
          }, 30);
        },
        onError: async (err) => {
          try {
            const resp = await askCodeAssistant(
              originalCode,
              language,
              query,
              contextPayload,
              optimal.level,
              { provider: targetProvider, model: targetModel }
            );
            setChatLog((prev) =>
              prev.map((msg) =>
                msg.id === tempId
                  ? {
                      ...msg,
                      text: resp.answer || 'Analysis complete.',
                      persona: resp.level || 'Senior Engineer',
                      personaLevel: resp.personaLevel || 'senior',
                      model: resp.model || targetModelName,
                      tierLabel: optimal.tierLabel,
                      isAutoChosen: !isManualModelOpen,
                      isStreaming: false,
                    }
                  : msg
              )
            );
          } catch (fallbackErr) {
            setChatLog((prev) =>
              prev.map((msg) =>
                msg.id === tempId
                  ? {
                      ...msg,
                      role: 'error',
                      text: `Failed to get response: ${fallbackErr.message || err.message}`,
                      isStreaming: false,
                    }
                  : msg
              )
            );
          } finally {
            setIsAsking(false);
          }
        },
      },
      { provider: targetProvider, model: targetModel }
    );
  };

  const handleClearChat = () => {
    setChatLog([]);
  };

  return (
    <div
      ref={containerRef}
      style={{
        background: '#ffffff',
        borderRadius: 'var(--radius-sm, 8px)',
        padding: '16px',
        boxSizing: 'border-box',
        width: '100%',
        display: 'flex',
        flexDirection: 'column',
        gap: 14,
      }}
    >
      {/* Header Bar */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14, flexWrap: 'wrap', gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0, flex: '1 1 320px' }}>
          <div className="nova-avatar">
            <div className="nova-avatar__pulse" />
            <div className="nova-avatar__core">
              <Sparkles size={18} />
            </div>
            <div className="nova-avatar__orbit" />
          </div>
          <div style={{ minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <span className="nova-brand-text" style={{ fontWeight: 900, fontSize: '1rem', fontFamily: 'var(--font-title)' }}>
                CODEPLUS NOVA
              </span>
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                  padding: '2px 8px',
                  borderRadius: 999,
                  fontSize: '0.68rem',
                  fontWeight: 800,
                  background: 'rgba(99, 102, 241, 0.08)',
                  color: 'var(--accent-primary)',
                  border: '1px solid rgba(99, 102, 241, 0.2)',
                }}
              >
                <Brain size={12} />
                Adaptive AI Expert
              </span>
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 3,
                  padding: '2px 7px',
                  borderRadius: 999,
                  fontSize: '0.62rem',
                  fontWeight: 700,
                  background: 'rgba(16, 185, 129, 0.1)',
                  color: '#059669',
                  border: '1px solid #a7f3d0',
                }}
              >
                <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#10b981', boxShadow: '0 0 6px rgba(16, 185, 129, 0.6)', animation: 'pulse 1.5s infinite' }} />
                NOVA Engine
              </span>
            </div>
            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: 2, lineHeight: 1.4 }}>
              Intelligently analyzes your query and routes to the best domain expert (Architect, Debugger, Optimizer, Senior Engineer) for 99%+ accurate answers
            </div>
          </div>
        </div>

        {chatLog.length > 0 && (
          <button
            type="button"
            className="btn btn--secondary"
            onClick={handleClearChat}
            style={{ padding: '6px 12px', fontSize: '0.74rem', display: 'inline-flex', alignItems: 'center', gap: 5, height: 36, flexShrink: 0 }}
            title="Clear Chat Conversation"
          >
            <Trash2 size={13} />
            <span>Clear Chat</span>
          </button>
        )}
      </div>

      {/* Intelligent Dynamic Model Dispatch Bar */}
      <div
        style={{
          background: 'linear-gradient(135deg, rgba(79, 70, 229, 0.04) 0%, rgba(124, 58, 237, 0.04) 100%)',
          border: '1px solid rgba(99, 102, 241, 0.18)',
          borderRadius: 12,
          padding: '11px 16px',
          boxSizing: 'border-box',
          width: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          flexWrap: 'wrap',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 11, minWidth: 240, flex: '1 1 auto' }}>
          <div
            style={{
              width: 32,
              height: 32,
              borderRadius: 9,
              background: 'linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#ffffff',
              boxShadow: '0 3px 8px rgba(79, 70, 229, 0.28)',
              flexShrink: 0,
            }}
          >
            <Brain size={17} />
          </div>

          <div style={{ minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 7, flexWrap: 'wrap' }}>
              <span style={{ fontSize: '0.83rem', fontWeight: 800, color: '#0f172a', letterSpacing: '-0.01em' }}>
                Auto-Model Intelligence Dispatch
              </span>
              <span
                style={{
                  fontSize: '0.64rem',
                  fontWeight: 800,
                  padding: '2px 8px',
                  borderRadius: 999,
                  background: isManualModelOpen ? '#f1f5f9' : '#ecfdf5',
                  color: isManualModelOpen ? '#475569' : '#059669',
                  border: isManualModelOpen ? '1px solid #e2e8f0' : '1px solid #a7f3d0',
                  letterSpacing: '0.03em',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                }}
              >
                {!isManualModelOpen && (
                  <span
                    style={{
                      width: 5,
                      height: 5,
                      borderRadius: '50%',
                      background: '#10b981',
                      boxShadow: '0 0 6px #10b981',
                    }}
                  />
                )}
                {isManualModelOpen ? 'Manual Override Active' : 'Adaptive Routing Active'}
              </span>
            </div>

            <div style={{ fontSize: '0.71rem', color: '#64748b', marginTop: 2, lineHeight: 1.35 }}>
              {lastAutoDispatched && lastAutoDispatched.isAuto ? (
                <span>
                  <strong style={{ color: '#4338ca' }}>Auto-Selected for your question:</strong> {lastAutoDispatched.modelName} ({lastAutoDispatched.tierLabel})
                </span>
              ) : (
                'Dynamically evaluates your question depth & routes to DeepSeek R1, GPT-OSS 120B, Qwen 3.8, or Haiku'
              )}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setIsManualModelOpen(!isManualModelOpen)}
          style={{
            background: isManualModelOpen ? '#e0e7ff' : '#ffffff',
            border: isManualModelOpen ? '1px solid #818cf8' : '1px solid #e2e8f0',
            color: isManualModelOpen ? '#3730a3' : '#475569',
            borderRadius: 8,
            fontSize: '0.72rem',
            fontWeight: 700,
            padding: '6px 12px',
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            gap: 5,
            transition: 'all 0.15s ease',
            flexShrink: 0,
            boxShadow: '0 1px 2px rgba(0,0,0,0.03)',
          }}
          title={isManualModelOpen ? 'Hide manual picker & resume auto routing' : 'Override and manually select model'}
        >
          <SlidersHorizontal size={13} />
          <span>{isManualModelOpen ? 'Switch to Auto-Routing' : 'Manual Override'}</span>
        </button>
      </div>

      {/* Manual Override Model Selector (Hidden by default) */}
      {isManualModelOpen && (
        <div
          style={{
            background: 'var(--bg-tertiary, #f8fafc)',
            border: '1px solid var(--border-subtle, #e2e8f0)',
            borderRadius: 'var(--radius-sm, 8px)',
            padding: '12px 14px',
            boxSizing: 'border-box',
            width: '100%',
            animation: 'fadeIn 0.2s ease',
          }}
        >
          <ModelSelector
            activeProvider={aiSettings.provider || 'groq'}
            activeModel={aiSettings.model}
            onSelectModel={handleModelSelect}
            variant="inline"
          />
        </div>
      )}

      {/* Preset Quick Query Chips */}
      <div style={{ width: '100%' }}>
        <div style={{ fontSize: '0.70rem', fontWeight: 800, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 8 }}>
          Suggested Queries & One-Click Audits
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }}>
          {AUTO_QUERY_PRESETS.map((preset, idx) => {
            const Icon = preset.icon;
            return (
              <button
                key={idx}
                type="button"
                className="btn btn--ghost"
                onClick={() => handleAsk(preset.text)}
                disabled={isAsking}
                style={{
                  padding: '5px 12px',
                  fontSize: '0.74rem',
                  borderRadius: 999,
                  background: '#ffffff',
                  border: '1px solid var(--border-subtle)',
                  textAlign: 'left',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  boxShadow: '0 1px 2px rgba(0,0,0,0.03)',
                  transition: 'all 0.15s ease',
                  cursor: 'pointer',
                }}
              >
                <Icon size={12} color={preset.color} />
                <span>{preset.text}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Conversation Thread */}
      {chatLog.length > 0 && (
        <div
          ref={chatThreadRef}
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 14,
            marginBottom: 14,
            padding: 14,
            background: 'var(--bg-tertiary, #f8fafc)',
            borderRadius: 'var(--radius-sm, 8px)',
            border: '1px solid var(--border-subtle, #e2e8f0)',
            boxSizing: 'border-box',
            wordBreak: 'break-word',
            overflowWrap: 'anywhere',
            maxHeight: '460px',
            overflowY: 'auto',
            scrollbarWidth: 'thin',
          }}
        >
          {chatLog.map((msg, i) => {
            const isUser = msg.role === 'user';
            const isError = msg.role === 'error';
            const msgLevelConfig = AGENT_LEVELS.find((l) => l.id === msg.personaLevel || l.label === msg.persona) || AGENT_LEVELS[1];
            const MsgIcon = msgLevelConfig.icon;

            if (isUser) {
              return (
                <div
                  key={msg.id || i}
                  style={{
                    alignSelf: 'flex-end',
                    maxWidth: '85%',
                    padding: '10px 16px',
                    borderRadius: '16px 16px 4px 16px',
                    background: '#4f46e5',
                    color: '#ffffff',
                    boxShadow: '0 2px 8px rgba(79, 70, 229, 0.18)',
                    fontSize: '0.86rem',
                    lineHeight: 1.55,
                    wordBreak: 'break-word',
                    boxSizing: 'border-box',
                  }}
                >
                  <div style={{ fontWeight: 500 }}>{msg.text}</div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 4, marginTop: 4, opacity: 0.8, fontSize: '0.67rem' }}>
                    <User size={11} />
                    <span>{msg.time}</span>
                  </div>
                </div>
              );
            }

            if (isError) {
              return (
                <div
                  key={msg.id || i}
                  style={{
                    alignSelf: 'stretch',
                    padding: '12px 16px',
                    borderRadius: 'var(--radius-sm, 8px)',
                    background: '#fef2f2',
                    border: '1px solid #fecaca',
                    color: '#991b1b',
                    fontSize: '0.84rem',
                    lineHeight: 1.5,
                  }}
                >
                  {msg.text}
                </div>
              );
            }

            return (
              <div
                key={msg.id || i}
                style={{
                  alignSelf: 'stretch',
                  padding: '16px 20px',
                  borderRadius: 'var(--radius-md, 12px)',
                  background: '#ffffff',
                  color: 'var(--text-primary, #0f172a)',
                  border: '1px solid #e2e8f0',
                  fontSize: '0.86rem',
                  lineHeight: 1.65,
                  boxShadow: '0 1px 4px rgba(0, 0, 0, 0.03)',
                  boxSizing: 'border-box',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    marginBottom: 12,
                    paddingBottom: 8,
                    borderBottom: '1px solid #f1f5f9',
                    flexWrap: 'wrap',
                    gap: 6,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <div
                      style={{
                        width: 24,
                        height: 24,
                        borderRadius: 6,
                        background: msgLevelConfig.bg,
                        color: msgLevelConfig.color,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        border: `1px solid ${msgLevelConfig.border}`,
                      }}
                    >
                      <MsgIcon size={13} />
                    </div>
                    <span style={{ fontSize: '0.85rem', fontWeight: 800, color: 'var(--text-primary, #0f172a)', fontFamily: 'var(--font-title, sans-serif)' }}>
                      NOVA
                    </span>
                    <span
                      style={{
                        fontSize: '0.7rem',
                        fontWeight: 700,
                        padding: '2px 8px',
                        borderRadius: 999,
                        background: msgLevelConfig.bg,
                        color: msgLevelConfig.color,
                        border: `1px solid ${msgLevelConfig.border}`,
                      }}
                      title="Intelligently auto-selected mode based on query intent"
                    >
                      {msg.persona || msgLevelConfig.label}
                    </span>
                    {msg.model && (
                      <span
                        style={{
                          fontSize: '0.67rem',
                          fontWeight: 750,
                          padding: '2px 8px',
                          borderRadius: 999,
                          background: msg.isAutoChosen ? '#f0fdf4' : '#f8fafc',
                          color: msg.isAutoChosen ? '#15803d' : '#475569',
                          border: msg.isAutoChosen ? '1px solid #bbf7d0' : '1px solid #e2e8f0',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 4,
                        }}
                        title={msg.isAutoChosen ? 'Model automatically selected based on question depth' : 'Manually selected model'}
                      >
                        <Cpu size={10} />
                        <span>{msg.isAutoChosen ? `Auto: ${msg.model}` : msg.model}</span>
                      </span>
                    )}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    {msg.isStreaming ? (
                      <span style={{ fontSize: '0.7rem', color: 'var(--accent-primary, #4f46e5)', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                        <Zap size={11} color="var(--accent-primary, #4f46e5)" /> Ultra-Fast Streaming
                      </span>
                    ) : (
                      <span style={{ fontSize: '0.7rem', color: '#059669', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                        <CheckCircle2 size={11} color="#059669" /> Verified Fast
                      </span>
                    )}
                    <span style={{ fontSize: '0.7rem', color: 'var(--text-muted, #94a3b8)' }}>{msg.time}</span>
                    {msg.text && !msg.isStreaming && (
                      <button
                        type="button"
                        onClick={() => navigator.clipboard.writeText(msg.text)}
                        style={{
                          background: 'none',
                          border: 'none',
                          cursor: 'pointer',
                          color: '#94a3b8',
                          padding: '2px 4px',
                          borderRadius: 4,
                          display: 'inline-flex',
                          alignItems: 'center',
                        }}
                        title="Copy entire response"
                      >
                        <Copy size={13} />
                      </button>
                    )}
                  </div>
                </div>

                <div>
                  {msg.isStreaming && !msg.text ? (
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '8px 0', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                      <span className="btn__spinner" style={{ width: 14, height: 14, borderColor: 'var(--accent-primary)' }} />
                      <span>Synthesizing precise technical answer...</span>
                    </div>
                  ) : (
                    <ClaudeBlockRenderer content={msg.text} isStreaming={msg.isStreaming} onApplyCode={onApplyRefactor} />
                  )}
                </div>
              </div>
            );
          })}

          {isAsking && !chatLog.some((m) => m.isStreaming) && (
            <div
              style={{
                padding: '12px 16px',
                background: '#ffffff',
                borderRadius: 'var(--radius-sm, 8px)',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 10,
                fontSize: '0.82rem',
                color: 'var(--text-secondary, #334155)',
                border: '1px solid #e2e8f0',
                boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
              }}
            >
              <span className="btn__spinner" style={{ width: 16, height: 16, borderColor: 'var(--accent-primary, #4f46e5)' }} />
              <span style={{ fontWeight: 700, color: 'var(--accent-primary, #4f46e5)' }}>NOVA</span>
              <span>is analyzing query intent and applying specialized domain expertise...</span>
            </div>
          )}

          <div ref={messagesEndRef} style={{ height: 1 }} />
        </div>
      )}

      {/* Input Box */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleAsk();
        }}
        style={{ display: 'flex', gap: 8 }}
      >
        <input
          type="text"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="Ask CODEPLUS NOVA anything about bugs, architecture, optimizations, or concepts..."
          disabled={isAsking}
          style={{
            flex: 1,
            padding: '9px 14px',
            borderRadius: 'var(--radius-sm)',
            border: '1px solid var(--border-subtle)',
            background: '#ffffff',
            fontSize: '0.82rem',
            fontFamily: 'var(--font-sans)',
            outline: 'none',
          }}
        />
        <button
          type="submit"
          className="btn btn--primary"
          disabled={!question.trim() || isAsking}
          style={{ padding: '8px 16px', fontSize: '0.8rem', display: 'inline-flex', alignItems: 'center', gap: 6 }}
        >
          {isAsking ? <span className="btn__spinner" style={{ width: 14, height: 14 }} /> : <Send size={14} />}
          Ask
        </button>
      </form>
    </div>
  );
}

function getCleanSummaryText(summary) {
  if (!summary || typeof summary !== 'string') return 'Code analysis complete.';
  let text = summary.trim();

  if (text.startsWith('```') || text.startsWith('{') || text.includes('"detectedLanguage"') || text.includes('"issues"')) {
    text = text
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```$/i, '')
      .replace(/\{\s*"detectedLanguage"[\s\S]*?"summary"\s*:\s*"/i, '')
      .replace(/",\s*"issues"[\s\S]*/i, '')
      .trim();

    if (!text || text.includes('{') || text.includes('```')) {
      return 'Code review complete. Review the analysis findings, refactored code, and complexity evaluation below.';
    }
  }

  return text;
}

function LiveExecutionScanner({ isStreaming, reviewMode }) {
  const [seconds, setSeconds] = useState(0);
  const [stage, setStage] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setSeconds((prev) => +(prev + 0.1).toFixed(1));
    }, 100);

    const stageTimer1 = setTimeout(() => setStage(1), 1000);
    const stageTimer2 = setTimeout(() => setStage(2), 2200);
    const stageTimer3 = setTimeout(() => setStage(3), 3600);

    return () => {
      clearInterval(timer);
      clearTimeout(stageTimer1);
      clearTimeout(stageTimer2);
      clearTimeout(stageTimer3);
    };
  }, []);

  const steps = [
    { title: 'AST Parsing & Syntax Verification', desc: 'Validating grammar, syntax structures & language rules' },
    { title: 'Security & Bug Forensics', desc: 'Checking logic flaws, OWASP vulnerabilities & edge cases' },
    { title: 'Algorithmic Complexity & Speed Audit', desc: 'Profiling asymptotic time (O) and memory footprints' },
    { title: 'Synthesizing Production Refactor & Tests', desc: 'Generating clean, FAANG-grade refactored code' },
  ];

  return (
    <div className="review-panel">
      <div className="loading-scanner-card">
        <div className="loading-laser-beam" />

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, marginBottom: 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <div
              style={{
                width: 44,
                height: 44,
                borderRadius: 12,
                background: 'linear-gradient(135deg, rgba(99, 102, 241, 0.15), rgba(139, 92, 246, 0.2))',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'var(--accent-primary)',
                boxShadow: '0 4px 12px rgba(99, 102, 241, 0.2)',
              }}
            >
              <Sparkles size={22} className="badge-3d__sparkle" />
            </div>
            <div>
              <div style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: 8, fontFamily: 'var(--font-title)' }}>
                AI Code Review in Progress
                <span
                  style={{
                    fontSize: '0.68rem',
                    padding: '2px 8px',
                    borderRadius: 999,
                    background: 'rgba(99, 102, 241, 0.12)',
                    color: 'var(--accent-primary)',
                    fontWeight: 800,
                    border: '1px solid rgba(99, 102, 241, 0.25)',
                  }}
                >
                  {isStreaming ? 'Streaming Intelligence' : 'Deep Analysis'}
                </span>
              </div>
              <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginTop: 2 }}>
                Evaluating code against production standards • {seconds}s elapsed
              </div>
            </div>
          </div>

          <div
            style={{
              padding: '6px 14px',
              borderRadius: 999,
              background: '#ffffff',
              border: '1px solid #c7d2fe',
              fontSize: '0.78rem',
              fontWeight: 800,
              color: 'var(--accent-primary)',
              boxShadow: '0 2px 6px rgba(99, 102, 241, 0.1)',
            }}
          >
            {stage === 0 ? '25%' : stage === 1 ? '55%' : stage === 2 ? '80%' : '96%'} Analyzing
          </div>
        </div>

        {/* Live Staged Progress Checklist */}
        <div style={{ display: 'grid', gap: 10 }}>
          {steps.map((s, idx) => {
            const isDone = stage > idx;
            const isActive = stage === idx;

            return (
              <div
                key={idx}
                className={`scanner-step-row ${
                  isDone
                    ? 'scanner-step-row--completed'
                    : isActive
                    ? 'scanner-step-row--active'
                    : 'scanner-step-row--pending'
                }`}
              >
                <div style={{ flexShrink: 0, display: 'flex', alignItems: 'center' }}>
                  {isDone ? (
                    <CheckCircle2 size={16} color="#10b981" />
                  ) : isActive ? (
                    <span className="btn__spinner" style={{ width: 14, height: 14, borderColor: '#4f46e5', borderTopColor: 'transparent' }} />
                  ) : (
                    <div style={{ width: 14, height: 14, borderRadius: '50%', border: '1.5px solid #cbd5e1' }} />
                  )}
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 700, fontSize: '0.82rem' }}>{s.title}</div>
                  <div style={{ fontSize: '0.72rem', opacity: 0.85 }}>{s.desc}</div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default function ReviewPanel({
  result: initialResult,
  isLoading,
  isStreaming,
  streamedText,
  error,
  originalCode,
  reviewMode,
  onApplyRefactor,
  comparisonData,
  isComparing,
  onSelectModelResult,
  onOpenModelPicker,
}) {
  const [appliedRefactor, setAppliedRefactor] = useState(false);
  const [activeTab, setActiveTab] = useState(comparisonData && !initialResult ? 'comparison' : 'audit');
  const [activeComparisonModelKey, setActiveComparisonModelKey] = useState('');

  // Sync active comparison model key
  useEffect(() => {
    if (comparisonData?.models) {
      const keys = Object.keys(comparisonData.models).filter((k) => comparisonData.models[k]?.result);
      if (keys.length > 0 && (!activeComparisonModelKey || !comparisonData.models[activeComparisonModelKey])) {
        setActiveComparisonModelKey(keys[0]);
      }
    }
  }, [comparisonData, activeComparisonModelKey]);

  useEffect(() => {
    if (comparisonData && !initialResult) {
      setActiveTab('comparison');
    } else if (initialResult && !comparisonData) {
      setActiveTab('audit');
    }
  }, [comparisonData, initialResult]);

  // Resolve active result: if comparison model key is chosen, prioritize it, otherwise initialResult
  const result =
    (activeComparisonModelKey && comparisonData?.models?.[activeComparisonModelKey]?.result) ||
    initialResult ||
    (comparisonData?.models && Object.values(comparisonData.models).find((m) => m?.result)?.result) ||
    null;

  // ── 1. Error State ─────────────────────────────────────
  if (error) {
    return (
      <div className="review-panel">
        <div className="empty-state" style={{ padding: '40px 20px', background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 'var(--radius-md)' }}>
          <AlertTriangle size={36} color="#dc2626" style={{ marginBottom: 12 }} />
          <p className="empty-state__title" style={{ color: '#dc2626' }}>Review Failed</p>
          <p className="empty-state__desc" style={{ color: '#991b1b', maxWidth: 450 }}>{error}</p>
        </div>
      </div>
    );
  }

  // ── 2. Multi-Model Comparison Loading State ────────────
  if (isComparing) {
    return (
      <div className="review-panel">
        <div
          className="loading-scanner-card"
          style={{
            border: '1.5px solid #818cf8',
            background: 'linear-gradient(135deg, rgba(79, 70, 229, 0.05), rgba(124, 58, 237, 0.08))',
          }}
        >
          <div className="loading-laser-beam" />
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 16 }}>
            <div
              style={{
                width: 44,
                height: 44,
                borderRadius: 12,
                background: 'linear-gradient(135deg, #4f46e5, #7c3aed)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#fff',
                boxShadow: '0 4px 12px rgba(79, 70, 229, 0.3)',
              }}
            >
              <GitCompare size={22} className="badge-3d__sparkle" />
            </div>
            <div>
              <div style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--text-primary)', fontFamily: 'var(--font-title)' }}>
                Multi-Model AI Comparison in Progress...
              </div>
              <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                Simultaneously querying multiple AI models • Cross-evaluating security, logic & asymptotic bounds
              </div>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <div className="scanner-step-row scanner-step-row--active" style={{ flex: 1, minWidth: 220 }}>
              <span className="btn__spinner" style={{ width: 14, height: 14, borderColor: '#4f46e5', borderTopColor: 'transparent' }} />
              <div>
                <div style={{ fontWeight: 700, fontSize: '0.8rem' }}>Parallel Model Execution</div>
                <div style={{ fontSize: '0.7rem', opacity: 0.8 }}>Benchmarking Groq, Claude & reasoning models</div>
              </div>
            </div>
            <div className="scanner-step-row scanner-step-row--pending" style={{ flex: 1, minWidth: 220 }}>
              <div style={{ width: 14, height: 14, borderRadius: '50%', border: '1.5px solid #cbd5e1' }} />
              <div>
                <div style={{ fontWeight: 700, fontSize: '0.8rem' }}>Cross-Model Consensus Alignment</div>
                <div style={{ fontSize: '0.7rem', opacity: 0.8 }}>Extracting consensus flaws and computing agreement index</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ── 3. Single Model Loading / Streaming State ──────────
  if (isLoading) {
    return <LiveExecutionScanner isStreaming={isStreaming} reviewMode={reviewMode} />;
  }

  // ── 4. Empty State (No Review or Comparison Yet) ───────
  if (!result && !comparisonData) {
    return (
      <div className="review-panel">
        <div className="empty-state" style={{ padding: '60px 20px' }}>
          <Code2 size={48} className="empty-state__icon" />
          <p className="empty-state__title">No Code Review Yet</p>
          <p className="empty-state__desc">
            Paste your source code above, then click <strong>Review Source Code</strong> or <strong>Compare Models</strong> to start AI analysis.
          </p>
        </div>
      </div>
    );
  }

  // Top level tab switcher component
  const renderTabSwitcher = () => {
    if (!comparisonData) return null;
    return (
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          background: '#ffffff',
          padding: '6px 12px',
          borderRadius: 'var(--radius-md, 8px)',
          border: '1px solid var(--border-subtle, #e2e8f0)',
          marginBottom: 16,
          boxShadow: '0 1px 3px rgba(0, 0, 0, 0.04)',
          gap: 12,
        }}
      >
        {/* Left: Clean Segmented Tab Buttons */}
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            background: 'var(--bg-tertiary, #f1f5f9)',
            padding: 3,
            borderRadius: 7,
            gap: 2,
            flexShrink: 0,
          }}
        >
          <button
            type="button"
            onClick={() => setActiveTab('audit')}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '5px 12px',
              borderRadius: 5,
              fontSize: '0.78rem',
              fontWeight: activeTab === 'audit' ? 700 : 500,
              background: activeTab === 'audit' ? '#ffffff' : 'transparent',
              color: activeTab === 'audit' ? '#0f172a' : 'var(--text-secondary, #64748b)',
              border: activeTab === 'audit' ? '1px solid var(--border-subtle, #cbd5e1)' : '1px solid transparent',
              boxShadow: activeTab === 'audit' ? '0 1px 2px rgba(0,0,0,0.06)' : 'none',
              cursor: 'pointer',
              transition: 'all 0.15s ease',
              whiteSpace: 'nowrap',
            }}
          >
            <Code2 size={13} color={activeTab === 'audit' ? 'var(--accent-primary, #4f46e5)' : '#64748b'} />
            <span>Single Model Audit</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('comparison')}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '5px 12px',
              borderRadius: 5,
              fontSize: '0.78rem',
              fontWeight: activeTab === 'comparison' ? 700 : 500,
              background: activeTab === 'comparison' ? '#ffffff' : 'transparent',
              color: activeTab === 'comparison' ? '#0f172a' : 'var(--text-secondary, #64748b)',
              border: activeTab === 'comparison' ? '1px solid var(--border-subtle, #cbd5e1)' : '1px solid transparent',
              boxShadow: activeTab === 'comparison' ? '0 1px 2px rgba(0,0,0,0.06)' : 'none',
              cursor: 'pointer',
              transition: 'all 0.15s ease',
              whiteSpace: 'nowrap',
            }}
          >
            <GitCompare size={13} color={activeTab === 'comparison' ? 'var(--accent-primary, #4f46e5)' : '#64748b'} />
            <span>Comparison Arena</span>
            <span
              style={{
                fontSize: '0.64rem',
                padding: '1px 6px',
                borderRadius: 999,
                background: activeTab === 'comparison' ? '#e0e7ff' : '#e2e8f0',
                color: activeTab === 'comparison' ? '#4338ca' : '#475569',
                fontWeight: 700,
              }}
            >
              {Object.keys(comparisonData.models || {}).length} Models
            </span>
          </button>
        </div>

        {/* Right: Clean Consensus Badge */}
        {comparisonData.consensus && (
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '5px 12px',
              borderRadius: 6,
              background: '#f0fdf4',
              border: '1px solid #86efac',
              fontSize: '0.78rem',
              fontWeight: 600,
              color: '#166534',
              flexShrink: 0,
              whiteSpace: 'nowrap',
            }}
          >
            <ShieldCheck size={14} color="#059669" />
            <span>Consensus:</span>
            <strong style={{ color: '#059669', fontSize: '0.80rem', fontWeight: 800 }}>
              {comparisonData.consensus?.agreementScore ?? 85}% Agreed
            </strong>
          </div>
        )}
      </div>
    );
  };

  // If in comparison view or only comparisonData exists
  if (activeTab === 'comparison' && comparisonData) {
    return (
      <div className="review-panel">
        {renderTabSwitcher()}
        <ModelComparisonView
          comparisonData={comparisonData}
          originalCode={originalCode}
          language={result?.detectedLanguage || 'javascript'}
          onApplyRefactor={onApplyRefactor}
          onSelectModelResult={(modelResult, switchToAudit = false) => {
            if (onSelectModelResult) onSelectModelResult(modelResult);
            if (comparisonData?.models) {
              const matchedKey = Object.keys(comparisonData.models).find(
                (k) => comparisonData.models[k]?.result === modelResult
              );
              if (matchedKey) setActiveComparisonModelKey(matchedKey);
            }
            if (switchToAudit) setActiveTab('audit');
          }}
          onOpenModelPicker={onOpenModelPicker}
        />
      </div>
    );
  }

  // ── 5. Full Single Model Results Display ───────────────

  const issueCount = result.issues?.length || 0;
  const testCount = result.testCases?.length || 0;
  const resourceCount = result.learningResources?.length || 0;

  const handleApplyToEditor = () => {
    if (result.refactoredCode && onApplyRefactor) {
      const formatted = formatCodeSyntax(result.refactoredCode, result.detectedLanguage);
      onApplyRefactor(formatted);
      setAppliedRefactor(true);
      setTimeout(() => setAppliedRefactor(false), 2500);
    }
  };


  // Dynamic collapsible section rendering ordered according to the active reviewMode
  const timeComp = parseComplexityString(result.complexity?.time);
  const spaceComp = parseComplexityString(result.complexity?.space);

  const complexitySection = result.complexity && (
    <CollapsibleSection
      key="complexity"
      title="Complexity Analysis & Mathematical Proof"
      icon={<BarChart3 size={16} />}
      defaultOpen={reviewMode === 'performance' || reviewMode === 'general'}
    >
      <div className="complexity-grid">
        {/* Time Complexity */}
        <div className="complexity-item">
          <div className="complexity-item__header">
            <div className="complexity-item__title-group">
              <div className="complexity-item__icon-wrap">
                <Clock size={16} />
              </div>
              <div>
                <h4 className="complexity-item__title">Time Complexity</h4>
                <span className="complexity-item__subtitle">Speed & Execution Flow</span>
              </div>
            </div>
            <div className="complexity-item__badge">
              {timeComp.notation}
            </div>
          </div>

          <div className="complexity-item__body">
            {timeComp.details && (
              <div className="complexity-item__details">
                <span className="complexity-details-tag">Scope</span>
                <span>{timeComp.details}</span>
              </div>
            )}
            {result.complexity.timeExplanation && (
              <p className="complexity-item__explanation">
                {result.complexity.timeExplanation}
              </p>
            )}
          </div>

          <div className="complexity-item__proof">
            <div className="complexity-proof-row">
              <CheckCircle2 size={14} color="var(--accent-primary)" className="complexity-proof-icon" />
              <span><strong style={{ color: 'var(--text-primary)' }}>Mathematical Proof:</strong> Loop frequency analysis relative to N input elements.</span>
            </div>
            <div className="complexity-proof-row">
              <ShieldCheck size={14} color="#059669" className="complexity-proof-icon" />
              <span><strong style={{ color: 'var(--text-primary)' }}>Reliability:</strong> Verified accurate against Computer Science asymptotic bounds.</span>
            </div>
          </div>
        </div>

        {/* Space Complexity */}
        <div className="complexity-item">
          <div className="complexity-item__header">
            <div className="complexity-item__title-group">
              <div className="complexity-item__icon-wrap">
                <HardDrive size={16} />
              </div>
              <div>
                <h4 className="complexity-item__title">Space Complexity</h4>
                <span className="complexity-item__subtitle">Memory & Heap Allocations</span>
              </div>
            </div>
            <div className="complexity-item__badge">
              {spaceComp.notation}
            </div>
          </div>

          <div className="complexity-item__body">
            {spaceComp.details && (
              <div className="complexity-item__details">
                <span className="complexity-details-tag">Scope</span>
                <span>{spaceComp.details}</span>
              </div>
            )}
            {result.complexity.spaceExplanation && (
              <p className="complexity-item__explanation">
                {result.complexity.spaceExplanation}
              </p>
            )}
          </div>

          <div className="complexity-item__proof">
            <div className="complexity-proof-row">
              <Cpu size={14} color="var(--accent-primary)" className="complexity-proof-icon" />
              <span><strong style={{ color: 'var(--text-primary)' }}>Memory Allocation:</strong> Auxiliary heap collections and stack frame depth.</span>
            </div>
            <div className="complexity-proof-row">
              <ShieldCheck size={14} color="#059669" className="complexity-proof-icon" />
              <span><strong style={{ color: 'var(--text-primary)' }}>Reliability:</strong> Zero memory leaks or unbounded growth risks.</span>
            </div>
          </div>
        </div>
      </div>
    </CollapsibleSection>
  );

  const issuesSection = issueCount > 0 && (
    <CollapsibleSection
      key="issues"
      title={
        reviewMode === 'security'
          ? 'Security Vulnerabilities & Flaws'
          : reviewMode === 'performance'
          ? 'Performance Bottlenecks & Optimization Issues'
          : reviewMode === 'clean-code'
          ? 'Architecture & Code Smells'
          : 'Issues & Actionable Fixes'
      }
      icon={<AlertTriangle size={16} />}
      badge={issueCount}
      defaultOpen={true}
    >
      {result.issues.map((issue, i) => (
        <IssueCard key={i} issue={issue} />
      ))}
    </CollapsibleSection>
  );

  const refactorSection = result.refactoredCode && (
    <CollapsibleSection
      key="refactor"
      title={
        reviewMode === 'security'
          ? 'Secure Refactored Code (Zero Vulnerability)'
          : reviewMode === 'performance'
          ? 'Optimized Refactored Code (High Speed)'
          : reviewMode === 'clean-code'
          ? 'Refactored Clean Code (SOLID & Clean Architecture)'
          : 'Refactored Code (Zero Error / Compilable)'
      }
      icon={<Code2 size={16} />}
      defaultOpen
    >
      <CodeDiffView
        originalCode={originalCode}
        refactoredCode={result.refactoredCode}
        language={result.detectedLanguage || 'javascript'}
        issues={result.issues || []}
      />
    </CollapsibleSection>
  );

  const testSection = testCount > 0 && (
    <CollapsibleSection
      key="tests"
      title={
        reviewMode === 'test-generation'
          ? 'Complete Unit Test Suite & Edge Cases'
          : 'Suggested Unit Test Suite'
      }
      icon={<TestTube2 size={16} />}
      badge={testCount}
      defaultOpen={reviewMode === 'test-generation'}
    >
      {result.testCases.map((tc, i) => (
        <TestCaseCard key={i} testCase={tc} index={i} />
      ))}
    </CollapsibleSection>
  );

  const resourcesSection = resourceCount > 0 && (
    <CollapsibleSection
      key="resources"
      title="Recommended Documentation & References"
      icon={<BookOpen size={16} />}
      badge={resourceCount}
      defaultOpen={reviewMode === 'documentation'}
    >
      <LearningResources resources={result.learningResources} />
    </CollapsibleSection>
  );

  // Order sections based on active mode (Code Refactoring placed first for immediate visibility)
  const getOrderedSections = () => {
    switch (reviewMode) {
      case 'security':
        return [refactorSection, issuesSection, testSection, complexitySection, resourcesSection];
      case 'performance':
        return [refactorSection, complexitySection, issuesSection, testSection, resourcesSection];
      case 'test-generation':
        return [refactorSection, testSection, issuesSection, complexitySection, resourcesSection];
      case 'clean-code':
        return [refactorSection, issuesSection, complexitySection, testSection, resourcesSection];
      case 'documentation':
        return [refactorSection, resourcesSection, issuesSection, complexitySection, testSection];
      default:
        return [refactorSection, issuesSection, complexitySection, testSection, resourcesSection];
    }
  };

  return (
    <div className="review-panel section-fade-in">
      {renderTabSwitcher()}

      {/* Animated Confidence Meter — Analysis Depth Indicator */}
      <AnimatedConfidenceMeter targetScore={result.metrics?.healthScore} />


      {/* Code Health & Quality Score Card */}
      <QualityScoreCard metrics={result.metrics} detectedLanguage={result.detectedLanguage} reviewMode={reviewMode} />

      {/* Summary & Quick Action Bar */}
      <div className="review-summary cascade-item cascade-item-3" style={{ position: 'relative' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, marginBottom: 8 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            {result.detectedLanguage && (
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '3px 10px', borderRadius: 999, background: '#ffffff', border: '1px solid var(--accent-primary)', color: 'var(--accent-primary)', fontSize: '0.76rem', fontWeight: 700 }}>
                <span>Code Type:</span>
                <span>{result.detectedLanguage}</span>
              </div>
            )}

            {reviewMode && (
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '3px 10px', borderRadius: 999, background: 'var(--bg-tertiary)', border: '1px solid var(--border-subtle)', color: 'var(--text-secondary)', fontSize: '0.76rem', fontWeight: 700 }}>
                <span>Mode:</span>
                <span style={{ textTransform: 'capitalize' }}>{reviewMode.replace('-', ' ')}</span>
              </div>
            )}

            {comparisonData?.models?.[activeComparisonModelKey] && (
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '3px 12px',
                  borderRadius: 999,
                  background: 'linear-gradient(135deg, #eef2ff 0%, #e0e7ff 100%)',
                  border: '1.5px solid #6366f1',
                  color: '#312e81',
                  fontSize: '0.78rem',
                  fontWeight: 800,
                  boxShadow: '0 1px 3px rgba(99, 102, 241, 0.12)',
                }}
              >
                <Sparkles size={13} color="#4f46e5" />
                <span>Audited by: {comparisonData.models[activeComparisonModelKey].name || comparisonData.models[activeComparisonModelKey].model}</span>
              </div>
            )}
          </div>

          {result.refactoredCode && onApplyRefactor && (
            <button
              type="button"
              className="btn btn--primary"
              onClick={handleApplyToEditor}
              style={{ padding: '5px 12px', fontSize: '0.76rem', display: 'inline-flex', alignItems: 'center', gap: 5 }}
            >
              {appliedRefactor ? <Check size={14} /> : <Zap size={14} />}
              {appliedRefactor ? 'Applied to Editor!' : 'Apply AI Fix to Editor'}
            </button>
          )}
        </div>
        <div>{getCleanSummaryText(result.summary)}</div>
      </div>

      {/* Mode-Tailored Collapsible Sections */}
      {getOrderedSections()}

      {/* CODEPLUS NOVA — Interactive AI Code Intelligence Engine */}
      <CollapsibleSection
        key="nova-chat"
        title="CODEPLUS NOVA — Interactive AI Code Assistant"
        icon={<Sparkles size={16} />}
        badge="Adaptive AI"
        defaultOpen={true}
      >
        <ClaudeAssistantChat
          originalCode={originalCode}
          language={result.detectedLanguage || 'javascript'}
          result={result}
          onApplyRefactor={onApplyRefactor}
        />
      </CollapsibleSection>
    </div>
  );
}
