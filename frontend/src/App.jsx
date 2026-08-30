import React, { useState, useCallback, useEffect, useRef } from 'react';
import { Send, StopCircle, Zap, Code2, LayoutDashboard, FileText, Sparkles, Shield, Target, Terminal, Cpu, ShieldCheck, Activity, GitCompare, Binary, ArrowRight, Copy, Check } from 'lucide-react';
import Header from './components/Header';
import LanguageSelector from './components/LanguageSelector';
import ReviewModeSelector from './components/ReviewModeSelector';
import CodeEditor from './components/CodeEditor';
import ReviewPanel from './components/ReviewPanel';
import ReviewHistory from './components/ReviewHistory';
import GitHubImport from './components/GitHubImport';
import RepositoryExplorer from './components/RepositoryExplorer';
import { useCodeReview } from './hooks/useCodeReview';
import { getLanguageById } from './utils/languages';
import { autoDetectLanguage } from './utils/languageDetector';
import { filterAndSortFiles, getAutoSelectFile } from './utils/fileFilters';

// Interactive Demo Presets for 1-click exploration
const PRESET_SNIPPETS = {
  security: {
    language: 'javascript',
    reviewMode: 'security',
    label: 'Loaded Security Audit Sample (JS)',
    code: `// Express.js API Endpoint with Security Vulnerabilities
const express = require('express');
const app = express();

app.post('/api/users/profile', async (req, res) => {
  const { username, role } = req.body;
  
  // Vulnerability 1: SQL Injection via direct concatenation
  const query = "SELECT * FROM users WHERE username = '" + username + "'";
  const user = await db.query(query);
  
  // Vulnerability 2: Insecure Privilege Escalation without authorization checks
  if (role) {
    await db.query("UPDATE users SET role = '" + role + "' WHERE username = '" + username + "'");
  }
  
  // Vulnerability 3: Reflected XSS payload in HTML response
  res.send("<h1>Welcome " + username + "</h1>");
});`
  },
  performance: {
    language: 'python',
    reviewMode: 'performance',
    label: 'Loaded Big-O Performance Sample (Python)',
    code: `# Inefficient Duplicate Detection with Quadratic O(N^2) Complexity
def find_duplicate_transactions(transactions):
    duplicates = []
    
    # Nested iteration over large list - High CPU & time complexity
    for i in range(len(transactions)):
        for j in range(i + 1, len(transactions)):
            if transactions[i]['id'] == transactions[j]['id']:
                # Redundant linear search in array
                if transactions[i] not in duplicates:
                    duplicates.append(transactions[i])
                    
    return duplicates

# Sample transaction stream
sample_data = [{'id': i % 500, 'amount': 100.0} for i in range(2000)]
print(f"Duplicates found: {len(find_duplicate_transactions(sample_data))}")`
  },
  'clean-code': {
    language: 'typescript',
    reviewMode: 'clean-code',
    label: 'Loaded Clean Architecture Sample (TypeScript)',
    code: `// Monolithic Order Processor violating Single Responsibility & Open-Closed Principles
interface OrderRequest {
  orderId: string;
  userEmail: string;
  items: Array<{ id: string; price: number; quantity: number }>;
  paymentMethod: 'stripe' | 'paypal';
}

export async function processCustomerOrder(request: OrderRequest) {
  // Logic mixing validation, pricing calculation, discount rules, payment and notifications
  if (!request.userEmail || !request.items.length) {
    throw new Error("Invalid order data");
  }

  let subtotal = 0;
  for (const item of request.items) {
    subtotal += item.price * item.quantity;
  }

  // Hardcoded business discount logic
  let discount = 0;
  if (subtotal > 200) discount = subtotal * 0.15;
  const tax = (subtotal - discount) * 0.08;
  const total = subtotal - discount + tax;

  // Unhandled payment gateway routing without abstractions
  if (request.paymentMethod === 'stripe') {
    console.log("Charging via Stripe:", total);
  } else {
    console.log("Charging via PayPal:", total);
  }

  return { success: true, finalAmount: total };
}`
  },
  'test-generation': {
    language: 'java',
    reviewMode: 'test-generation',
    label: 'Loaded Unit Test Suite Sample (Java)',
    code: `// Business Logic Class: Tiered Loyalty Discount Calculator
public class LoyaltyDiscountCalculator {

    public double calculateDiscount(double orderTotal, String tier, int customerTenureMonths) {
        if (orderTotal < 0) {
            throw new IllegalArgumentException("Order total cannot be negative");
        }

        double rate = 0.0;
        if ("PLATINUM".equalsIgnoreCase(tier)) {
            rate = 0.20;
        } else if ("GOLD".equalsIgnoreCase(tier)) {
            rate = 0.12;
        } else if ("SILVER".equalsIgnoreCase(tier)) {
            rate = 0.05;
        }

        // Additional tenure bonus for long-time customers
        if (customerTenureMonths >= 24) {
            rate += 0.05;
        }

        // Cap maximum discount at 25%
        rate = Math.min(rate, 0.25);
        return orderTotal * rate;
    }
}`
  }
};

export default function App() {
  const [language, setLanguage] = useState('python');
  const [code, setCode] = useState(() => getLanguageById('python').sampleCode);
  const [reviewMode, setReviewMode] = useState('general');
  const [showHistory, setShowHistory] = useState(false);
  const [useStreaming, setUseStreaming] = useState(true);
  const [repoData, setRepoData] = useState(null);
  const [autoDetectNotice, setAutoDetectNotice] = useState(null);
  const [copiedInput, setCopiedInput] = useState(false);

  const {
    isLoading,
    isStreaming,
    streamedText,
    result,
    error,
    history,
    submitReview,
    submitStreamingReview,
    switchReviewMode,
    cancelStream,
    clearResult,
    clearHistory,
    deleteHistoryItem,
    restoreReview,
  } = useCodeReview();

  const autoDetectTimeoutRef = useRef(null);

  const isDocFile = (filename) => {
    if (!filename) return false;
    const lower = filename.toLowerCase();
    return lower.endsWith('.md') || lower.endsWith('.txt') || lower.includes('readme') || lower.includes('doc');
  };

  const handleLoadPreset = useCallback((presetKey) => {
    const preset = PRESET_SNIPPETS[presetKey];
    if (!preset) return;
    setLanguage(preset.language);
    setReviewMode(preset.reviewMode);
    setCode(preset.code);
    activeFilePathRef.current = '';

    // Scroll to editor smoothly
    const editorEl = document.querySelector('.editor-section');
    if (editorEl) {
      editorEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    setAutoDetectNotice({
      label: preset.label,
      confidence: 100,
    });
    if (autoDetectTimeoutRef.current) clearTimeout(autoDetectTimeoutRef.current);
    autoDetectTimeoutRef.current = setTimeout(() => {
      setAutoDetectNotice(null);
    }, 3500);
  }, []);

  const handleCodeChange = useCallback((newCode) => {
    setCode(newCode);

    // Auto-detect language immediately on paste / input
    const detected = autoDetectLanguage(newCode);
    if (detected && detected.id && detected.id !== language) {
      setLanguage(detected.id);
      const langConfig = getLanguageById(detected.id);
      setAutoDetectNotice({
        label: langConfig.label || detected.id,
        confidence: Math.round(detected.confidence * 100),
      });

      if (autoDetectTimeoutRef.current) clearTimeout(autoDetectTimeoutRef.current);
      autoDetectTimeoutRef.current = setTimeout(() => {
        setAutoDetectNotice(null);
      }, 3500);
    }
  }, [language]);

  const handleLanguageChange = useCallback((newLangId) => {
    setLanguage(newLangId);
    if (autoDetectTimeoutRef.current) clearTimeout(autoDetectTimeoutRef.current);
    setAutoDetectNotice(null);
    const langConfig = getLanguageById(newLangId);
    if (langConfig && langConfig.sampleCode) {
      setCode(langConfig.sampleCode);
    }
  }, []);

  // Track current active file path for auto-select logic
  const activeFilePathRef = useRef('');

  const handleModeChange = useCallback((newMode) => {
    setReviewMode(newMode);
    if (result && code.trim()) {
      switchReviewMode(newMode, code, language, useStreaming);
    } else {
      cancelStream();
    }
  }, [result, code, language, useStreaming, switchReviewMode, cancelStream]);

  // Auto-select first relevant file when review mode changes while a repo is loaded
  useEffect(() => {
    if (!repoData || !repoData.codeFiles) return;

    const { sortedFiles, relevantCount } = filterAndSortFiles(repoData.codeFiles, reviewMode);
    const autoFile = getAutoSelectFile(sortedFiles, relevantCount, activeFilePathRef.current);

    if (autoFile) {
      // Load the auto-selected file
      if (autoFile.inlineContent) {
        setCode(autoFile.inlineContent);
        const detected = autoDetectLanguage(autoFile.inlineContent, autoFile.name);
        if (detected?.id) setLanguage(detected.id);
        activeFilePathRef.current = autoFile.path;
      } else if (autoFile.downloadUrl) {
        fetch(autoFile.downloadUrl)
          .then((res) => res.ok ? res.text() : '')
          .then((rawCode) => {
            if (rawCode) {
              setCode(rawCode);
              const detected = autoDetectLanguage(rawCode, autoFile.name);
              if (detected?.id) setLanguage(detected.id);
              activeFilePathRef.current = autoFile.path;
            }
          })
          .catch(() => {});
      }
    }
  }, [reviewMode, repoData]);

  const handleSubmit = useCallback(() => {
    if (!code.trim()) return;
    if (useStreaming) {
      submitStreamingReview(code, language, reviewMode);
    } else {
      submitReview(code, language, reviewMode);
    }
  }, [code, language, reviewMode, useStreaming, submitReview, submitStreamingReview]);

  const handleHistorySelect = useCallback((item) => {
    setLanguage(item.language);
    setReviewMode(item.reviewMode);
    if (item.fullCode || item.code) {
      setCode(item.fullCode || item.code);
    }
    if (item.result) {
      restoreReview(item.result);
    }
    setShowHistory(false);

    // Scroll to editor smoothly
    const editorEl = document.querySelector('.editor-section');
    if (editorEl) {
      editorEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    // Show temporary notice
    setAutoDetectNotice({
      label: `Restored ${item.language.toUpperCase()} (${item.reviewMode})`,
      confidence: 100,
    });
    if (autoDetectTimeoutRef.current) clearTimeout(autoDetectTimeoutRef.current);
    autoDetectTimeoutRef.current = setTimeout(() => {
      setAutoDetectNotice(null);
    }, 3500);
  }, [restoreReview]);

  const handleGitHubImport = useCallback((payload) => {
    if (typeof payload === 'string') {
      setCode(payload);
      const detected = autoDetectLanguage(payload);
      if (detected?.id) setLanguage(detected.id);
    } else if (payload && typeof payload === 'object') {
      setRepoData(payload);
      if (payload.code) {
        setCode(payload.code);
        const detected = autoDetectLanguage(payload.code, payload.activeFilePath);
        if (detected?.id) setLanguage(detected.id);
        if (isDocFile(payload.activeFilePath)) {
          setReviewMode('documentation');
        }
      }
    }
  }, []);

  const handleExplorerFileSelect = useCallback((newCode, filename) => {
    setCode(newCode);
    const detected = autoDetectLanguage(newCode, filename);
    if (detected?.id) setLanguage(detected.id);
    // Track active file path for auto-select logic
    activeFilePathRef.current = filename || '';
    if (isDocFile(filename)) {
      setReviewMode('documentation');
    }
  }, []);

  const handleApplyRefactor = useCallback((newRefactoredCode) => {
    if (!newRefactoredCode) return;
    setCode(newRefactoredCode);
    const detected = autoDetectLanguage(newRefactoredCode);
    if (detected?.id) setLanguage(detected.id);

    // Smooth scroll back up to the Code Editor
    const editorEl = document.querySelector('.editor-section');
    if (editorEl) {
      editorEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    // Show temporary confirmation badge
    setAutoDetectNotice({
      label: 'Refactored Code Applied to Editor',
      confidence: 100,
    });
    setTimeout(() => {
      setAutoDetectNotice(null);
    }, 3500);
  }, []);

  const handleCopyInputCode = useCallback(() => {
    if (!code) return;
    navigator.clipboard.writeText(code);
    setCopiedInput(true);
    setTimeout(() => setCopiedInput(false), 2000);
  }, [code]);

  return (
    <div className={`app-container theme-mode-${reviewMode}`}>
      {/* 3D Light Ambient Spatial Background */}
      <div className="bg-spatial-3d" aria-hidden="true">
        <div className="bg-spatial-3d__orb bg-spatial-3d__orb--1" />
        <div className="bg-spatial-3d__orb bg-spatial-3d__orb--2" />
        <div className="bg-spatial-3d__orb bg-spatial-3d__orb--3" />
        
        <div className="bg-spatial-3d__cube bg-spatial-3d__cube--1">
          <div className="cube-face cube-face--front" />
          <div className="cube-face cube-face--back" />
          <div className="cube-face cube-face--right" />
          <div className="cube-face cube-face--left" />
          <div className="cube-face cube-face--top" />
          <div className="cube-face cube-face--bottom" />
        </div>
        
        <div className="bg-spatial-3d__cube bg-spatial-3d__cube--2">
          <div className="cube-face cube-face--front" />
          <div className="cube-face cube-face--back" />
          <div className="cube-face cube-face--right" />
          <div className="cube-face cube-face--left" />
          <div className="cube-face cube-face--top" />
          <div className="cube-face cube-face--bottom" />
        </div>

        <div className="bg-spatial-3d__grid-plane" />
      </div>

      <Header
        onToggleHistory={() => setShowHistory(!showHistory)}
        historyCount={history.length}
      />

      {/* Clean & Modern Hero Showcase */}
      <div className="clean-hero-showcase">
        {/* Ambient Lighting Aura */}
        <div className="clean-hero-aura" aria-hidden="true" />

        {/* Simple, Powerful Headline */}
        <h2 className="clean-hero-title">
          Write Better Code. <span className="clean-hero-title__accent">Fix Bugs in Seconds.</span>
        </h2>
        <p className="clean-hero-subtitle">
          Paste your code or connect a GitHub repository to detect security vulnerabilities, optimize performance, and refactor code.
        </p>

        {/* 3 Simple Steps Flow (Main Content Breakdown) */}
        <div className="clean-steps-flow">
          <div className="clean-step-item">
            <div className="clean-step-item__number">1</div>
            <div className="clean-step-item__content">
              <h4 className="clean-step-item__title">Paste or Import Code</h4>
              <p className="clean-step-item__desc">Use the editor below or load files directly from GitHub.</p>
            </div>
          </div>

          <div className="clean-step-divider" aria-hidden="true">
            <ArrowRight size={16} />
          </div>

          <div className="clean-step-item">
            <div className="clean-step-item__number">2</div>
            <div className="clean-step-item__content">
              <h4 className="clean-step-item__title">Choose Your Focus</h4>
              <p className="clean-step-item__desc">Select Security, Speed, Clean Code, or Unit Tests.</p>
            </div>
          </div>

          <div className="clean-step-divider" aria-hidden="true">
            <ArrowRight size={16} />
          </div>

          <div className="clean-step-item">
            <div className="clean-step-item__number">3</div>
            <div className="clean-step-item__content">
              <h4 className="clean-step-item__title">Get Instant Fixes</h4>
              <p className="clean-step-item__desc">See side-by-side diffs and apply fixes directly into your editor.</p>
            </div>
          </div>
        </div>

        {/* Interactive Demos Bar */}
        <div className="clean-demo-strip">
          <span className="clean-demo-strip__label">
            <Sparkles size={14} className="clean-demo-strip__icon" />
            Try a quick example:
          </span>
          <div className="clean-demo-buttons">
            <button
              type="button"
              className="clean-demo-btn"
              onClick={() => handleLoadPreset('security')}
              title="Load JavaScript SQL Injection demo"
            >
              <span className="clean-demo-btn__badge">Security</span>
              <span>SQL Injection Bug</span>
            </button>

            <button
              type="button"
              className="clean-demo-btn"
              onClick={() => handleLoadPreset('performance')}
              title="Load Python Slow Nested Loop demo"
            >
              <span className="clean-demo-btn__badge clean-demo-btn__badge--amber">Speed</span>
              <span>Slow Nested Loop</span>
            </button>

            <button
              type="button"
              className="clean-demo-btn"
              onClick={() => handleLoadPreset('clean-code')}
              title="Load TypeScript Messy Code Refactor demo"
            >
              <span className="clean-demo-btn__badge clean-demo-btn__badge--indigo">Refactor</span>
              <span>Messy Architecture</span>
            </button>

            <button
              type="button"
              className="clean-demo-btn"
              onClick={() => handleLoadPreset('test-generation')}
              title="Load Java Unit Test Suite demo"
            >
              <span className="clean-demo-btn__badge clean-demo-btn__badge--emerald">Tests</span>
              <span>Generate Unit Tests</span>
            </button>
          </div>
        </div>
      </div>

      {/* Control Toolbar */}
      <div className="control-toolbar">
        <div className="control-toolbar__row">
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 12, flexWrap: 'wrap' }}>
            <LanguageSelector selected={language} onChange={handleLanguageChange} />
            {autoDetectNotice && (
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '7px 12px',
                  borderRadius: 'var(--radius-sm)',
                  background: '#ecfdf5',
                  border: '1px solid #a7f3d0',
                  color: '#047857',
                  fontSize: '0.76rem',
                  fontWeight: 700,
                  height: 42,
                  boxSizing: 'border-box',
                  animation: 'fadeIn 0.2s ease-in',
                }}
              >
                <Sparkles size={14} color="#059669" />
                <span>{autoDetectNotice.label.includes('Applied') ? autoDetectNotice.label : `Auto-detected: ${autoDetectNotice.label}`}</span>
              </div>
            )}
          </div>
          <GitHubImport onImport={handleGitHubImport} />
        </div>
        <ReviewModeSelector selected={reviewMode} onChange={handleModeChange} />
      </div>

      {/* Repository Explorer (Visible when a GitHub Repo is imported) */}
      {repoData && (
        <RepositoryExplorer
          repoData={repoData}
          onSelectFile={handleExplorerFileSelect}
          reviewMode={reviewMode}
        />
      )}

      {/* Main Stacked Layout */}
      <div className="stacked-layout">
        {/* TOP SECTION: Source Code / Document Input */}
        <section className="editor-section">
          <div className="section-title">
            <Code2 size={18} />
            {reviewMode === 'documentation' ? 'Document / README Input' : 'Source Code Input'}
          </div>
          <div className="glass-card">
            <div className="glass-card__header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div className="glass-card__title">
                  {reviewMode === 'documentation' ? 'Document Editor (Markdown)' : 'Code Editor'}
                </div>
                <span className="editor-lang-badge">
                  {getLanguageById(language)?.label || language}
                </span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <span className="editor-stats-text">
                  {code ? code.split('\n').length : 0} lines • {code ? code.length : 0} chars
                </span>
                <button
                  type="button"
                  className="editor-header-btn"
                  onClick={handleCopyInputCode}
                  title="Copy code to clipboard"
                >
                  {copiedInput ? (
                    <>
                      <Check size={13} color="var(--success)" />
                      <span style={{ color: 'var(--success)' }}>Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy size={13} />
                      <span>Copy</span>
                    </>
                  )}
                </button>
                <label
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                    fontSize: '0.78rem',
                    color: 'var(--text-muted)',
                    cursor: 'pointer',
                    fontWeight: 600,
                  }}
                  title="Stream response tokens in real-time"
                >
                  <input
                    type="checkbox"
                    checked={useStreaming}
                    onChange={(e) => setUseStreaming(e.target.checked)}
                    style={{ accentColor: 'var(--accent-primary)' }}
                  />
                  <Zap size={13} />
                  Stream Response
                </label>
              </div>
            </div>
            <CodeEditor
              code={code}
              onChange={handleCodeChange}
              language={language}
            />
          </div>

          {/* Action Toolbar */}
          <div style={{ marginTop: 16, display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
            {isLoading ? (
              <button className="btn btn--primary btn--lg" onClick={cancelStream}>
                <StopCircle size={18} />
                Cancel Review
              </button>
            ) : (
              <button
                className={`btn btn--primary btn--lg${code.trim() ? ' btn--glow' : ''}`}
                onClick={handleSubmit}
                disabled={!code.trim()}
              >
                {reviewMode === 'documentation' ? (
                  <>
                    <FileText size={18} />
                    Review Documentation (README)
                  </>
                ) : (
                  <>
                    <Send size={18} />
                    Review Source Code
                  </>
                )}
              </button>
            )}
            {result && (
              <button className="btn btn--ghost" onClick={clearResult}>
                Clear Output
              </button>
            )}
          </div>
        </section>

        {/* BOTTOM SECTION: Review Analysis Outcome */}
        <section className={`results-section${result ? ' section-fade-in' : ''}`}>
          <div className="section-title">
            <LayoutDashboard size={18} />
            {reviewMode === 'documentation' ? 'Documentation Review Outcome' : 'Code Review Outcome & Analysis'}
          </div>
          <ReviewPanel
            result={result}
            isLoading={isLoading}
            isStreaming={isStreaming}
            streamedText={streamedText}
            error={error}
            originalCode={code}
            reviewMode={reviewMode}
            onApplyRefactor={handleApplyRefactor}
          />
        </section>
      </div>

      {/* History Drawer */}
      {showHistory && (
        <ReviewHistory
          history={history}
          onSelect={handleHistorySelect}
          onClose={() => setShowHistory(false)}
          onClear={clearHistory}
          onDeleteOne={deleteHistoryItem}
        />
      )}

      {/* Professional Footer */}
      <footer className="app-footer">
        <span>Powered by</span>
        <span className="app-footer__brand">CODEPLUS</span>
        <span className="app-footer__dot" />
        <span>Enterprise Code Intelligence</span>
        <span className="app-footer__dot" />
        <span>© {new Date().getFullYear()}</span>
      </footer>
    </div>
  );
}
