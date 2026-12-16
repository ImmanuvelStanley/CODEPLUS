import '../../styles/reviews.css';
import React, { useState, useEffect } from 'react';
import { AlertTriangle, Code2, BookOpen, TestTube2, BarChart3, Clock, HardDrive, ShieldCheck, Zap, Sparkles, Check, CheckCircle2, Cpu, GitCompare } from 'lucide-react';
import CollapsibleSection from '../../components/CollapsibleSection';
import CodeDiffView from '../diff/CodeDiffView';
import LearningResources from './LearningResources';
import ModelComparisonView from '../models/ModelComparisonView';
import { formatCodeSyntax } from '../../utils/codeFormatter';

import { parseComplexityString, AnimatedConfidenceMeter, QualityScoreCard, IssueCard, TestCaseCard } from './ReviewCards';
import AssistantChat from '../assistant/AssistantChat';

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

export default function ReviewPanel({
  result: initialResult,
  isLoading,
  isStreaming,
  streamedText,
  error,
  originalCode,
  language: parentLanguage,
  reviewMode,
  onApplyRefactor,
  comparisonData,
  isComparing,
  onSelectModelResult,
  onOpenModelPicker,
}) {
  const [appliedRefactor, setAppliedRefactor] = useState(false);
  const [activeTab, setActiveTab] = useState(comparisonData ? 'comparison' : 'audit');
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
    if (comparisonData) {
      setActiveTab('comparison');
    } else if (initialResult && !comparisonData) {
      setActiveTab('audit');
    }
  }, [comparisonData]);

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

  if (isLoading || isComparing) {
    return (
      <div className="review-progress" role="status">
        <span className="btn__spinner" />
        {isComparing ? 'Comparing selected models…' : 'Reviewing your code…'}
      </div>
    );
  }

  if (!result && !comparisonData) return null;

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
              {comparisonData.consensus?.agreementScore ?? '—'}% agreement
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
      title="Complexity estimates"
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
        language={result.detectedLanguage || parentLanguage || 'javascript'}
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
        <AssistantChat
          originalCode={originalCode}
          language={result.detectedLanguage || parentLanguage || 'javascript'}
          result={result}
          onApplyRefactor={onApplyRefactor}
        />
      </CollapsibleSection>
    </div>
  );
}
