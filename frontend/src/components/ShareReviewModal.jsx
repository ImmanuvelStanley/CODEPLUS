import React, { useState } from 'react';
import { Share2, Copy, Check, X, ExternalLink, Link2, Globe, Shield } from 'lucide-react';
import { shareReviewApi } from '../api/client';

export default function ShareReviewModal({ isOpen, onClose, code, language, reviewMode, result }) {
  const [isSharing, setIsSharing] = useState(false);
  const [shareUrl, setShareUrl] = useState('');
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState(null);

  const handleGenerateLink = async () => {
    setIsSharing(true);
    setError(null);
    try {
      const data = await shareReviewApi({
        code,
        language,
        reviewMode,
        result,
        title: `${language.toUpperCase()} Code Review — ${result?.summary || 'Analysis'}`,
      });

      const url = `${window.location.origin}${window.location.pathname}?review=${data.id}`;
      setShareUrl(url);
    } catch (err) {
      setError(err.message || 'Failed to generate share link.');
    } finally {
      setIsSharing(false);
    }
  };

  const handleCopy = () => {
    if (!shareUrl) return;
    navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (!isOpen) return null;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card modal-card--share" onClick={(e) => e.stopPropagation()}>
        <div className="modal-card__header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div className="modal-card__icon-box">
              <Share2 size={20} color="var(--accent-primary)" />
            </div>
            <div>
              <h3 className="modal-card__title">Share Review Permalink</h3>
              <p className="modal-card__subtitle">Create an immutable, shareable link for your code review</p>
            </div>
          </div>
          <button type="button" className="modal-close-btn" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <div className="modal-card__body">
          {!shareUrl ? (
            <div style={{ textAlign: 'center', padding: '16px 0' }}>
              <div style={{ marginBottom: 12 }}>
                <span className="badge-3d badge-3d--emerald">
                  {result?.issues?.length || 0} Issues Detected • Score: {result?.qualityScore?.score || 95}%
                </span>
              </div>
              <p style={{ fontSize: '0.82rem', color: '#94a3b8', lineHeight: 1.5, margin: '0 auto 20px', maxWidth: 420 }}>
                Generate a permanent URL to share this audit, side-by-side diff, and refactored code with your teammates or pull request.
              </p>
              <button
                type="button"
                className="btn btn--primary btn--lg btn--glow"
                onClick={handleGenerateLink}
                disabled={isSharing}
              >
                {isSharing ? (
                  <>
                    <span className="btn__spinner" />
                    Generating Encrypted Link...
                  </>
                ) : (
                  <>
                    <Link2 size={16} />
                    Create Shareable Link
                  </>
                )}
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <label className="settings-label">Your Unique Review Permalink</label>
              <div className="key-input-wrap">
                <input
                  type="text"
                  readOnly
                  className="settings-input"
                  value={shareUrl}
                  onClick={(e) => e.target.select()}
                />
                <button
                  type="button"
                  className="btn btn--primary"
                  style={{ marginLeft: 8, flexShrink: 0, padding: '8px 16px' }}
                  onClick={handleCopy}
                >
                  {copied ? (
                    <>
                      <Check size={14} />
                      Copied!
                    </>
                  ) : (
                    <>
                      <Copy size={14} />
                      Copy Link
                    </>
                  )}
                </button>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 4 }}>
                <a
                  href={shareUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="settings-link"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}
                >
                  <ExternalLink size={12} />
                  Open in New Tab
                </a>
                <span style={{ fontSize: '0.72rem', color: '#64748b' }}>
                  <Shield size={12} style={{ display: 'inline', marginRight: 3, verticalAlign: -2 }} />
                  Encrypted &amp; Persistent
                </span>
              </div>
            </div>
          )}

          {error && (
            <div className="compiler-error-alert" style={{ marginTop: 12 }}>
              <span>{error}</span>
            </div>
          )}
        </div>

        <div className="modal-card__footer">
          <button type="button" className="btn btn--ghost" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
