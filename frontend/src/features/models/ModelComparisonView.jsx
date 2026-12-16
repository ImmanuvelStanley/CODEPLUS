import '../../styles/comparison.css';
import React, { useState, useRef } from 'react';
import {
  GitCompare,
  ShieldCheck,
  Zap,
  Clock,
  HardDrive,
  AlertOctagon,
  AlertTriangle,
  AlertCircle,
  Info,
  CheckCircle2,
  Sparkles,
  ArrowRight,
  Code2,
  Copy,
  Check,
  Layers,
  Award,
} from 'lucide-react';
import CodeDiffView from '../diff/CodeDiffView';

export default function ModelComparisonView({
  comparisonData,
  originalCode,
  language,
  onApplyRefactor,
  onSelectModelResult,
  onOpenModelPicker,
}) {
  const [activeModelTab, setActiveModelTab] = useState('');
  const [copiedModel, setCopiedModel] = useState(null);
  const [adoptedModel, setAdoptedModel] = useState(null);
  const [highlightOutput, setHighlightOutput] = useState(false);
  const outputSectionRef = useRef(null);

  if (!comparisonData || !comparisonData.models) {
    return (
      <div className="empty-state" style={{ padding: '40px 20px' }}>
        <GitCompare size={36} color="var(--accent-primary)" />
        <p className="empty-state__title">No Comparison Data Available</p>
        <p className="empty-state__desc">Run a multi-model comparison from the toolbar to evaluate outputs side-by-side.</p>
      </div>
    );
  }

  const modelKeys = Object.keys(comparisonData.models);
  const models = modelKeys.map((k) => comparisonData.models[k]).filter((m) => m && m.result);
  const consensus = comparisonData.consensus || {};

  const currentSelectedKey = activeModelTab || modelKeys[0];
  const selectedModelData = comparisonData.models[currentSelectedKey] || models[0];

  const handleCopyCode = (code, key) => {
    if (!code) return;
    navigator.clipboard.writeText(code);
    setCopiedModel(key);
    setTimeout(() => setCopiedModel(null), 2000);
  };

  const handleAdoptCode = (code, modelName) => {
    if (code && onApplyRefactor) {
      onApplyRefactor(code);
      setAdoptedModel(modelName);
      setTimeout(() => setAdoptedModel(null), 3000);
      const editorEl = document.querySelector('.editor-section');
      if (editorEl) {
        editorEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  };

  const handleSelectModel = (key, shouldScroll = false) => {
    setActiveModelTab(key);
    const chosen = comparisonData.models[key];
    if (chosen?.result && onSelectModelResult) {
      onSelectModelResult(chosen.result, false);
    }
    if (shouldScroll) {
      setHighlightOutput(true);
      setTimeout(() => setHighlightOutput(false), 2000);
      setTimeout(() => {
        const el = outputSectionRef.current || document.getElementById('model-output-arena');
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 50);
    }
  };

  const handleInspectModelInAudit = (modelData) => {
    if (modelData?.result && onSelectModelResult) {
      onSelectModelResult(modelData.result, true);
    }
  };

  return (
    <div className="model-comparison-arena section-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* ── 1. Top Consensus & Agreement Banner ────────────────────────── */}
      <div
        className="glass-card"
        style={{
          padding: '20px 24px',
          background: 'linear-gradient(135deg, rgba(79, 70, 229, 0.08), rgba(124, 58, 237, 0.05))',
          border: '1.5px solid var(--border-active)',
          borderRadius: 'var(--radius-lg)',
          boxShadow: 'var(--shadow-3d-md)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 14, marginBottom: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div
              style={{
                width: 44,
                height: 44,
                borderRadius: 12,
                background: 'linear-gradient(135deg, #4f46e5, #7c3aed)',
                color: '#ffffff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 4px 12px rgba(79, 70, 229, 0.3)',
              }}
            >
              <GitCompare size={22} />
            </div>
            <div>
              <div style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--text-primary)', fontFamily: 'var(--font-title)', display: 'flex', alignItems: 'center', gap: 8 }}>
                <span>Multi-Model AI Comparison Arena</span>
                <span
                  style={{
                    fontSize: '0.68rem',
                    fontWeight: 800,
                    padding: '2px 8px',
                    borderRadius: 999,
                    background: '#e0e7ff',
                    color: '#4338ca',
                    border: '1px solid #c7d2fe',
                    textTransform: 'uppercase',
                  }}
                >
                  {models.length} Models Evaluated
                </span>
              </div>
              <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginTop: 2 }}>
                Cross-evaluating output accuracy, security posture, and asymptotic efficiency
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            {onOpenModelPicker && (
              <button
                type="button"
                className="btn btn--secondary"
                onClick={onOpenModelPicker}
                style={{
                  height: 38,
                  fontSize: '0.76rem',
                  padding: '0 14px',
                  background: '#ffffff',
                  boxShadow: '0 2px 6px rgba(0,0,0,0.04)',
                }}
                title="Select different models to compare from all AI providers"
              >
                <GitCompare size={14} color="var(--accent-primary)" />
                <span>Change / Add Models</span>
              </button>
            )}

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 12,
                background: '#ffffff',
                padding: '8px 16px',
                borderRadius: 'var(--radius-md)',
                border: '1px solid var(--border-subtle)',
                boxShadow: '0 2px 6px rgba(0, 0, 0, 0.04)',
              }}
            >
              <div>
                <div style={{ fontSize: '0.68rem', fontWeight: 800, textTransform: 'uppercase', color: 'var(--text-muted)' }}>
                  Consensus Agreement
                </div>
                <div style={{ fontSize: '1.1rem', fontWeight: 900, color: consensus.agreementScore >= 70 ? '#059669' : '#d97706' }}>
                  {consensus.agreementScore ?? 85}%
                </div>
              </div>
              <Award size={26} color={consensus.agreementScore >= 70 ? '#059669' : '#d97706'} />
            </div>
          </div>
        </div>

        {/* Expert Recommendation Box */}
        {consensus.recommendation && (
          <div
            style={{
              padding: '12px 16px',
              borderRadius: 'var(--radius-sm)',
              background: '#ffffff',
              border: '1px solid #c7d2fe',
              fontSize: '0.82rem',
              color: 'var(--text-primary)',
              lineHeight: 1.5,
              display: 'flex',
              alignItems: 'flex-start',
              gap: 10,
            }}
          >
            <Sparkles size={16} color="var(--accent-primary)" style={{ flexShrink: 0, marginTop: 2 }} />
            <div>
              <strong style={{ color: 'var(--accent-primary)' }}>Consensus Insight: </strong>
              {consensus.recommendation}
            </div>
          </div>
        )}
      </div>

      {/* ── 2. Comparative Scorecard Matrix ───────────────────────────── */}
      <div>
        <div style={{ fontSize: '0.86rem', fontWeight: 800, fontFamily: 'var(--font-title)', color: 'var(--text-primary)', marginBottom: 12, display: 'flex', alignItems: 'center', gap: 6 }}>
          <Layers size={16} color="var(--accent-primary)" />
          <span>Side-by-Side Model Scorecard Matrix</span>
        </div>

        <div className="model-comparison-grid">
          {models.map((m, idx) => {
            const res = m.result || {};
            const score = res.overallScore ?? res.metrics?.healthScore ?? res.healthScore ?? 80;
            const issues = res.issues || [];
            const critical = res.criticalCount ?? issues.filter((i) => (i.severity || '').toLowerCase() === 'critical').length;
            const high = res.highCount ?? issues.filter((i) => (i.severity || '').toLowerCase() === 'high').length;
            const isSelected = (currentSelectedKey === modelKeys[idx]);

            let scoreColor = '#10b981';
            let scoreBg = '#ecfdf5';
            if (score < 50) {
              scoreColor = '#dc2626';
              scoreBg = '#fef2f2';
            } else if (score < 75) {
              scoreColor = '#d97706';
              scoreBg = '#fffbeb';
            }

            return (
              <div
                key={idx}
                className={`glass-card model-card-item ${isSelected ? 'is-selected' : ''}`}
                onClick={() => handleSelectModel(modelKeys[idx], false)}
                style={{
                  padding: 18,
                  borderRadius: 'var(--radius-md)',
                  border: isSelected ? '2px solid var(--accent-primary)' : '1px solid var(--border-subtle)',
                  cursor: 'pointer',
                  position: 'relative',
                  background: isSelected ? 'rgba(255, 255, 255, 0.98)' : '#ffffff',
                  boxShadow: isSelected ? '0 8px 24px rgba(79, 70, 229, 0.15)' : 'var(--shadow-3d-sm)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8, marginBottom: 12 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0, flex: 1 }}>
                    <div
                      style={{
                        width: 28,
                        height: 28,
                        borderRadius: 8,
                        background: 'var(--accent-light)',
                        color: 'var(--accent-primary)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontWeight: 800,
                        fontSize: '0.78rem',
                        flexShrink: 0,
                      }}
                    >
                      {idx + 1}
                    </div>
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div
                        style={{
                          fontSize: '0.86rem',
                          fontWeight: 800,
                          color: 'var(--text-primary)',
                          lineHeight: 1.25,
                          wordBreak: 'break-word',
                        }}
                      >
                        {m.name || m.model}
                      </div>
                      <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 6, marginTop: 2 }}>
                        <span>Provider: {m.provider.toUpperCase()}</span>
                        {m.latencyMs && (
                          <span>• {(m.latencyMs / 1000).toFixed(2)}s</span>
                        )}
                      </div>
                    </div>
                  </div>

                  {isSelected && (
                    <div
                      style={{
                        fontSize: '0.6rem',
                        fontWeight: 800,
                        padding: '2px 7px',
                        borderRadius: 999,
                        background: 'var(--accent-primary)',
                        color: '#ffffff',
                        textTransform: 'uppercase',
                        letterSpacing: '0.03em',
                        whiteSpace: 'nowrap',
                        flexShrink: 0,
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 3,
                        boxShadow: '0 1px 4px rgba(79, 70, 229, 0.25)',
                      }}
                    >
                      <Check size={10} strokeWidth={3} />
                      <span>Active</span>
                    </div>
                  )}
                </div>

                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 12px', background: scoreBg, borderRadius: 'var(--radius-sm)', marginBottom: 12 }}>
                  <span style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-secondary)' }}>Quality Score:</span>
                  <span style={{ fontSize: '1.15rem', fontWeight: 900, color: scoreColor }}>{score}/100</span>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: '0.76rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--border-subtle)', paddingBottom: 6 }}>
                    <span style={{ color: 'var(--text-muted)' }}>Flaws Detected:</span>
                    <span style={{ fontWeight: 700, color: critical > 0 ? '#dc2626' : high > 0 ? '#ea580c' : 'var(--text-primary)' }}>
                      {critical > 0 ? `${critical} Critical` : ''} {high > 0 ? `${high} High` : ''} {issues.length === 0 ? '0 Flaws' : `${issues.length} Total`}
                    </span>
                  </div>

                  {res.complexity && (
                    <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--border-subtle)', paddingBottom: 6 }}>
                      <span style={{ color: 'var(--text-muted)' }}>Asymptotic Time:</span>
                      <span style={{ fontWeight: 700, fontFamily: 'var(--font-mono)' }}>{res.complexity.time || 'N/A'}</span>
                    </div>
                  )}

                  {res.complexity && (
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ color: 'var(--text-muted)' }}>Memory (Space):</span>
                      <span style={{ fontWeight: 700, fontFamily: 'var(--font-mono)' }}>{res.complexity.space || 'O(1)'}</span>
                    </div>
                  )}
                </div>

                <div className="model-card__actions">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleSelectModel(modelKeys[idx], true);
                    }}
                    className={`model-action-btn model-action-btn--view ${isSelected ? 'is-selected' : ''}`}
                    title="View output from this model"
                  >
                    <span className="model-action-btn__text">View Output</span>
                    <ArrowRight size={13} className="model-action-btn__icon model-action-btn__icon--arrow" />
                  </button>

                  {res.refactoredCode && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleAdoptCode(res.refactoredCode, m.name || m.model);
                        if (m.result && onSelectModelResult) {
                          onSelectModelResult(m.result, false);
                        }
                      }}
                      className="model-action-btn model-action-btn--apply"
                      title="Apply this model's refactored output directly into the code editor tab"
                    >
                      <Zap size={13} className="model-action-btn__icon model-action-btn__icon--zap" />
                      <span className="model-action-btn__text">Apply to Editor</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleInspectModelInAudit(m);
                    }}
                    className="model-action-btn model-action-btn--inspect"
                    title="View this model's full audit report in the editor tab"
                  >
                    <span className="model-action-btn__text">Inspect In Audit</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ── 3. Cross-Model Consensus Findings ────────────────────────── */}
      {consensus.consensusIssues && consensus.consensusIssues.length > 0 && (
        <div
          className="glass-card"
          style={{
            padding: '18px 20px',
            borderRadius: 'var(--radius-md)',
            border: '1px solid #fde68a',
            background: 'linear-gradient(135deg, #fffbeb, #ffffff)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
            <ShieldCheck size={18} color="#d97706" />
            <div style={{ fontSize: '0.88rem', fontWeight: 800, color: '#92400e', fontFamily: 'var(--font-title)' }}>
              High-Confidence Consensus Flaws (Verified by Multiple AI Models)
            </div>
          </div>
          <p style={{ fontSize: '0.74rem', color: '#b45309', marginBottom: 12 }}>
            These issues were independently discovered and confirmed by 2 or more separate AI models, representing guaranteed bugs or vulnerabilities.
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {consensus.consensusIssues.map((issue, idx) => (
              <div
                key={idx}
                style={{
                  padding: '12px 14px',
                  borderRadius: 'var(--radius-sm)',
                  background: '#ffffff',
                  border: '1px solid #fde68a',
                  boxShadow: '0 2px 4px rgba(217, 119, 6, 0.06)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6, marginBottom: 6 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span
                      style={{
                        fontSize: '0.64rem',
                        fontWeight: 800,
                        padding: '2px 8px',
                        borderRadius: 4,
                        background: '#dc2626',
                        color: '#ffffff',
                        textTransform: 'uppercase',
                      }}
                    >
                      {issue.severity || 'CRITICAL'}
                    </span>
                    <strong style={{ fontSize: '0.84rem', color: 'var(--text-primary)' }}>
                      {issue.line ? `Line ${issue.line}: ` : ''}{issue.title}
                    </strong>
                  </div>

                  <span
                    style={{
                      fontSize: '0.68rem',
                      fontWeight: 700,
                      padding: '2px 8px',
                      borderRadius: 999,
                      background: '#ecfdf5',
                      color: '#059669',
                      border: '1px solid #a7f3d0',
                    }}
                  >
                    <Check size={11} style={{ marginRight: 4, verticalAlign: '-1px' }} />
                    Verified by {issue.confirmedByModels?.join(', ') || 'All Models'}
                  </span>
                </div>

                <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginBottom: 6 }}>
                  {issue.description}
                </div>

                {issue.suggestion && (
                  <div style={{ fontSize: '0.74rem', color: '#047857', background: '#ecfdf5', padding: '6px 10px', borderRadius: 4, border: '1px solid #a7f3d0' }}>
                    <strong>Remediation: </strong>{issue.suggestion}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── 4. Multi-Model Refactored Code Comparison Arena ─────────── */}
      <div
        ref={outputSectionRef}
        id="model-output-arena"
        className="glass-card"
        style={{
          borderRadius: 'var(--radius-md)',
          overflow: 'hidden',
          scrollMarginTop: 90,
          transition: 'box-shadow 0.4s ease, border-color 0.4s ease',
          borderColor: highlightOutput ? 'var(--accent-primary)' : 'var(--border-subtle)',
          boxShadow: highlightOutput
            ? '0 0 0 3px rgba(79, 70, 229, 0.35), var(--shadow-3d-lg)'
            : 'var(--shadow-3d-sm)',
        }}
      >
        {/* Selected Model Output Actions */}
        {selectedModelData?.result?.refactoredCode && (
          <div
            style={{
              padding: '12px 20px',
              background: '#ffffff',
              borderBottom: '1px solid var(--border-subtle)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 10,
            }}
          >
            <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                  padding: '3px 9px',
                  borderRadius: 6,
                  background: 'var(--accent-light)',
                  color: 'var(--accent-primary)',
                  fontWeight: 800,
                  fontSize: '0.72rem',
                }}
              >
                <Code2 size={12} />
                {selectedModelData?.name || selectedModelData?.model}
              </span>
              {selectedModelData.result.summary && (
                <span style={{ color: 'var(--text-muted)', fontStyle: 'italic', fontSize: '0.74rem' }}>
                  {selectedModelData.result.summary}
                </span>
              )}
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <button
                type="button"
                className="editor-header-btn"
                onClick={() => handleCopyCode(selectedModelData.result.refactoredCode, currentSelectedKey)}
              >
                {copiedModel === currentSelectedKey ? (
                  <>
                    <Check size={13} color="var(--success)" />
                    <span style={{ color: 'var(--success)' }}>Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy size={13} />
                    <span>Copy Solution</span>
                  </>
                )}
              </button>

              <button
                type="button"
                className="btn btn--secondary"
                onClick={() => handleInspectModelInAudit(selectedModelData)}
                style={{ padding: '6px 12px', fontSize: '0.74rem', height: 32 }}
                title="View this model's full audit, complexity, and metrics in Single Model In-Depth Audit"
              >
                <Code2 size={13} />
                <span>View Full Audit in Editor</span>
              </button>

              <button
                type="button"
                className="btn btn--primary"
                onClick={() => handleAdoptCode(selectedModelData.result.refactoredCode, selectedModelData.name)}
                style={{ padding: '6px 14px', fontSize: '0.74rem', height: 32 }}
                title="Replace code in the Code Editor tab with this model's refactored solution"
              >
                {adoptedModel === selectedModelData.name ? (
                  <>
                    <Check size={13} />
                    <span>Applied to Code Editor!</span>
                  </>
                ) : (
                  <>
                    <Zap size={13} />
                    <span>Adopt to Code Editor Tab</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {/* Diff View for Selected Model */}
        {selectedModelData?.result?.refactoredCode ? (
          <div style={{ padding: '16px 20px' }}>
            <CodeDiffView
              originalCode={originalCode}
              refactoredCode={selectedModelData.result.refactoredCode}
              language={language || 'javascript'}
              issues={selectedModelData.result.issues || []}
            />
          </div>
        ) : (
          <div style={{ padding: 30, textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.82rem' }}>
            No refactored snippet produced by this model.
          </div>
        )}
      </div>
    </div>
  );
}
