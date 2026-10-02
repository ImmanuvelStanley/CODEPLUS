import React, { useState, useMemo } from 'react';
import {
  X,
  Trash2,
  Clock,
  Code2,
  Sparkles,
  ShieldAlert,
  Zap,
  FileText,
  TestTube2,
  ArrowRight,
  Search,
  Copy,
  Check,
  Calendar,
} from 'lucide-react';
import { LANGUAGES } from '../utils/languages';

const MODE_META = {
  general: { label: 'Code Review', icon: Code2, color: '#4f46e5', bg: '#eef2ff', border: '#c7d2fe' },
  documentation: { label: 'Doc Review', icon: FileText, color: '#059669', bg: '#ecfdf5', border: '#a7f3d0' },
  security: { label: 'Security Audit', icon: ShieldAlert, color: '#dc2626', bg: '#fef2f2', border: '#fca5a5' },
  performance: { label: 'Performance', icon: Zap, color: '#d97706', bg: '#fffbeb', border: '#fde68a' },
  'clean-code': { label: 'Clean Code', icon: Sparkles, color: '#7c3aed', bg: '#f5f3ff', border: '#ddd6fe' },
  'test-generation': { label: 'Test Generation', icon: TestTube2, color: '#0891b2', bg: '#ecfeff', border: '#a5f3fc' },
};

function formatRelativeTime(timestamp) {
  if (!timestamp) return '';
  const date = new Date(timestamp);
  const now = new Date();
  const diffMs = now - date;
  const diffSec = Math.floor(diffMs / 1000);
  const diffMin = Math.floor(diffSec / 60);
  const diffHour = Math.floor(diffMin / 60);
  const diffDay = Math.floor(diffHour / 24);

  if (diffSec < 45) return 'Just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  if (diffHour < 24) return `${diffHour}h ago`;
  if (diffDay === 1) return 'Yesterday';
  if (diffDay < 7) return `${diffDay}d ago`;
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

function getLanguageLabel(langId) {
  if (!langId) return 'Code';
  const found = LANGUAGES.find((l) => l.id.toLowerCase() === langId.toLowerCase());
  return found ? found.label : langId.charAt(0).toUpperCase() + langId.slice(1);
}

export default function ReviewHistory({ history, clientIp, onSelect, onClose, onClear, onDeleteOne }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFilter, setSelectedFilter] = useState('all');
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [copiedId, setCopiedId] = useState(null);

  // Extract unique languages present in history
  const uniqueLanguages = useMemo(() => {
    const set = new Set();
    history.forEach((item) => {
      if (item.language) set.add(item.language);
    });
    return Array.from(set);
  }, [history]);

  // Filter history items
  const filteredHistory = useMemo(() => {
    return history.filter((item) => {
      // Language filter
      if (selectedFilter !== 'all' && item.language !== selectedFilter) {
        return false;
      }
      // Search query filter
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      const codeMatch = (item.code || item.fullCode || '').toLowerCase().includes(q);
      const langMatch = (item.language || '').toLowerCase().includes(q);
      const modeMatch = (item.reviewMode || '').toLowerCase().includes(q);
      const summaryMatch = (item.summary || '').toLowerCase().includes(q);
      return codeMatch || langMatch || modeMatch || summaryMatch;
    });
  }, [history, searchQuery, selectedFilter]);

  const handleCopyCode = (e, item) => {
    e.stopPropagation();
    const textToCopy = item.fullCode || item.code || '';
    if (navigator.clipboard) {
      navigator.clipboard.writeText(textToCopy);
      setCopiedId(item.id);
      setTimeout(() => setCopiedId(null), 2000);
    }
  };

  const handleDeleteItem = (e, itemId) => {
    e.stopPropagation();
    if (onDeleteOne) {
      onDeleteOne(itemId);
    }
  };

  return (
    <>
      <div className="history-overlay" onClick={onClose} />
      <aside className="history-drawer">
        {/* Drawer Header */}
        <div className="history-drawer__header">
          <div className="history-drawer__header-left">
            <div className="history-drawer__icon-badge">
              <Clock size={18} />
            </div>
            <div>
              <div className="history-drawer__title-row">
                <h2 className="history-drawer__title">Review History</h2>
                <div className="history-device-badge" title={`Isolated session for IP: ${clientIp || '127.0.0.1'}`}>
                  <span className="history-device-badge__dot" />
                  <span className="history-device-badge__ip">{clientIp || '127.0.0.1'}</span>
                  <span className="history-device-badge__pill">Device Isolated</span>
                </div>
              </div>
              <p className="history-drawer__subtitle">
                {history.length} {history.length === 1 ? 'saved review' : 'saved reviews'} • Unique to your device IP
              </p>
            </div>
          </div>

          <div className="history-drawer__header-actions">
            {history.length > 0 && !showClearConfirm && (
              <button
                className="btn-history-clear"
                onClick={() => setShowClearConfirm(true)}
                title="Clear all review history"
              >
                <Trash2 size={14} />
                <span>Clear All</span>
              </button>
            )}

            {showClearConfirm && (
              <div className="history-clear-confirm">
                <span className="history-clear-confirm__text">Clear all?</span>
                <button
                  className="history-clear-confirm__btn history-clear-confirm__btn--yes"
                  onClick={() => {
                    onClear();
                    setShowClearConfirm(false);
                  }}
                >
                  Yes
                </button>
                <button
                  className="history-clear-confirm__btn history-clear-confirm__btn--no"
                  onClick={() => setShowClearConfirm(false)}
                >
                  Cancel
                </button>
              </div>
            )}

            <button
              className="btn-history-close"
              onClick={onClose}
              title="Close history drawer"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Search & Filter Toolbar (Visible when there are items) */}
        {history.length > 0 && (
          <div className="history-drawer__toolbar">
            <div className="history-search-box">
              <Search size={15} className="history-search-box__icon" />
              <input
                type="text"
                className="history-search-box__input"
                placeholder="Search history by code, language or keywords..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              {searchQuery && (
                <button
                  className="history-search-box__clear"
                  onClick={() => setSearchQuery('')}
                  title="Clear search"
                >
                  <X size={13} />
                </button>
              )}
            </div>

            {uniqueLanguages.length > 1 && (
              <div className="history-filter-chips">
                <button
                  className={`history-filter-chip ${selectedFilter === 'all' ? 'history-filter-chip--active' : ''}`}
                  onClick={() => setSelectedFilter('all')}
                >
                  All ({history.length})
                </button>
                {uniqueLanguages.map((lang) => {
                  const count = history.filter((h) => h.language === lang).length;
                  return (
                    <button
                      key={lang}
                      className={`history-filter-chip ${selectedFilter === lang ? 'history-filter-chip--active' : ''}`}
                      onClick={() => setSelectedFilter(lang)}
                    >
                      {getLanguageLabel(lang)} ({count})
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Drawer Body / Items List */}
        <div className="history-drawer__body">
          {history.length === 0 ? (
            <div className="history-empty-state">
              <div className="history-empty-state__icon-box">
                <Clock size={36} />
              </div>
              <h3 className="history-empty-state__title">No Review History Yet</h3>
              <p className="history-empty-state__desc">
                When you run code reviews or security audits, they are automatically saved here uniquely for your device IP ({clientIp || '127.0.0.1'}). Other devices and concurrent users will never see or mix with your reviews.
              </p>
            </div>
          ) : filteredHistory.length === 0 ? (
            <div className="history-empty-state">
              <div className="history-empty-state__icon-box">
                <Search size={32} />
              </div>
              <h3 className="history-empty-state__title">No Matches Found</h3>
              <p className="history-empty-state__desc">
                No saved reviews match your search "{searchQuery}".
              </p>
              <button
                className="btn-history-clear-filter"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedFilter('all');
                }}
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <div className="history-items-list">
              {filteredHistory.map((item) => {
                const modeMeta = MODE_META[item.reviewMode] || MODE_META.general;
                const ModeIcon = modeMeta.icon;
                const langLabel = getLanguageLabel(item.language);
                const codeSnippet = item.code || item.fullCode || '';
                const lineCount = codeSnippet.split('\n').length;
                const isCopied = copiedId === item.id;

                return (
                  <div
                    key={item.id}
                    className="history-card"
                    onClick={() => onSelect(item)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onSelect(item);
                      }
                    }}
                  >
                    {/* Card Header: Badges & Action Buttons */}
                    <div className="history-card__header">
                      <div className="history-card__badges">
                        {/* Language Badge */}
                        <span className="history-badge history-badge--lang">
                          <Code2 size={12} className="history-badge__icon" />
                          <span>{langLabel}</span>
                        </span>

                        {/* Mode Badge */}
                        <span
                          className="history-badge history-badge--mode"
                          style={{
                            color: modeMeta.color,
                            backgroundColor: modeMeta.bg,
                            borderColor: modeMeta.border,
                          }}
                        >
                          <ModeIcon size={12} className="history-badge__icon" />
                          <span>{modeMeta.label}</span>
                        </span>

                        {/* Score Tag if available */}
                        {typeof item.score === 'number' && (
                          <span
                            className={`history-badge ${
                              item.score >= 80
                                ? 'history-badge--score-good'
                                : item.score >= 60
                                ? 'history-badge--score-avg'
                                : 'history-badge--score-low'
                            }`}
                          >
                            Score: {item.score}/100
                          </span>
                        )}
                      </div>

                      {/* Quick Actions (Copy & Delete) */}
                      <div className="history-card__quick-actions">
                        <button
                          className="history-icon-btn"
                          onClick={(e) => handleCopyCode(e, item)}
                          title="Copy snippet to clipboard"
                        >
                          {isCopied ? <Check size={13} color="#059669" /> : <Copy size={13} />}
                        </button>
                        <button
                          className="history-icon-btn history-icon-btn--delete"
                          onClick={(e) => handleDeleteItem(e, item.id)}
                          title="Delete this history entry"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>

                    {/* Code Snippet Box (Clean Syntax Layout with Monospace & Line Count) */}
                    <div className="history-card__code-container">
                      <div className="history-card__code-header">
                        <span className="history-card__code-lines">
                          {lineCount} {lineCount === 1 ? 'line' : 'lines'}
                        </span>
                        <span className="history-card__code-lang-label">
                          {langLabel}
                        </span>
                      </div>
                      <pre className="history-card__code-preview">
                        <code>{codeSnippet}</code>
                      </pre>
                    </div>

                    {/* AI Review Summary / Issues Highlight (if present) */}
                    {item.summary && (
                      <div className="history-card__summary">
                        <Sparkles size={13} className="history-card__summary-icon" />
                        <p className="history-card__summary-text">
                          {item.summary}
                        </p>
                      </div>
                    )}

                    {/* Card Footer: Timestamp & Restore CTA */}
                    <div className="history-card__footer">
                      <div className="history-card__time" title={new Date(item.timestamp).toLocaleString()}>
                        <Calendar size={12} className="history-card__time-icon" />
                        <span>{formatRelativeTime(item.timestamp)}</span>
                        <span className="history-card__time-bullet">·</span>
                        <span className="history-card__time-full">
                          {new Date(item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>

                      <div className="history-card__cta">
                        <span>Load to Editor</span>
                        <ArrowRight size={13} className="history-card__cta-arrow" />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Drawer Footer with IP Privacy Verification */}
        <div className="history-drawer__footer">
          <div className="history-drawer__footer-security">
            <span className="history-drawer__footer-dot" />
            <span className="history-drawer__footer-text">
              Device IP Isolation: <strong>{clientIp || '127.0.0.1'}</strong>
            </span>
          </div>
          <span className="history-drawer__footer-note">Reviews never mix with concurrent users</span>
        </div>
      </aside>
    </>
  );
}
