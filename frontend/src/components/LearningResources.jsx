import React, { useState } from 'react';
import {
  ExternalLink,
  Copy,
  Check,
  BookOpen,
  ShieldCheck,
  Zap,
  Award,
  CheckCircle2,
} from 'lucide-react';

const CATEGORY_CONFIG = {
  'Security Standard': {
    icon: ShieldCheck,
    bg: '#fef2f2',
    color: '#dc2626',
    border: '#fecaca',
    badge: 'Security Standard',
  },
  'Performance Guide': {
    icon: Zap,
    bg: '#fffbeb',
    color: '#d97706',
    border: '#fde68a',
    badge: 'Performance Guide',
  },
  'Best Practice': {
    icon: Award,
    bg: '#eef2ff',
    color: '#4f46e5',
    border: '#c7d2fe',
    badge: 'Best Practice',
  },
  'Official Documentation': {
    icon: BookOpen,
    bg: '#f0fdf4',
    color: '#16a34a',
    border: '#bbf7d0',
    badge: 'Official Documentation',
  },
};

export default function LearningResources({ resources }) {
  const [copiedIdx, setCopiedIdx] = useState(null);

  if (!resources || !Array.isArray(resources) || resources.length === 0) {
    return null;
  }

  const handleCopyLink = (url, index) => {
    if (!url) return;
    navigator.clipboard.writeText(url);
    setCopiedIdx(index);
    setTimeout(() => setCopiedIdx(null), 2000);
  };

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 14 }}>
      {resources.map((resource, index) => {
        const categoryKey = resource.category || 'Official Documentation';
        const config = CATEGORY_CONFIG[categoryKey] || CATEGORY_CONFIG['Official Documentation'];
        const IconComponent = config.icon;
        const isCopied = copiedIdx === index;

        return (
          <div
            key={index}
            style={{
              background: '#ffffff',
              border: '1px solid var(--border-subtle)',
              borderRadius: 'var(--radius-md)',
              padding: '16px 18px',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: 12,
              boxShadow: '0 2px 8px rgba(15, 23, 42, 0.03)',
              transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
            }}
            className="resource-card"
          >
            <div>
              {/* Header: Category Badge & Reference Number */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 5,
                    padding: '3px 9px',
                    borderRadius: 999,
                    fontSize: '0.72rem',
                    fontWeight: 700,
                    background: config.bg,
                    color: config.color,
                    border: `1px solid ${config.border}`,
                  }}
                >
                  <IconComponent size={13} />
                  {config.badge}
                </span>

                <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 600 }}>
                  Ref #{index + 1}
                </span>
              </div>

              {/* Resource Title */}
              <div
                style={{
                  fontSize: '0.92rem',
                  fontWeight: 800,
                  color: 'var(--text-primary)',
                  fontFamily: 'var(--font-title)',
                  lineHeight: '1.35',
                  marginBottom: 10,
                }}
              >
                {resource.title}
              </div>

              {/* ⚡ High-Impact Key Takeaway Callout (TL;DR) */}
              <div
                style={{
                  background: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  borderLeft: `3.5px solid ${config.color}`,
                  borderRadius: 6,
                  padding: '9px 12px',
                  marginBottom: 10,
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 5,
                    fontSize: '0.72rem',
                    fontWeight: 800,
                    color: config.color,
                    textTransform: 'uppercase',
                    letterSpacing: '0.04em',
                    marginBottom: 4,
                  }}
                >
                  <CheckCircle2 size={13} />
                  <span>Key Rule & Takeaway</span>
                </div>
                <div
                  style={{
                    fontSize: '0.8rem',
                    fontWeight: 600,
                    color: 'var(--text-primary)',
                    lineHeight: '1.45',
                  }}
                >
                  {resource.keyTakeaway || resource.reason}
                </div>
              </div>

              {/* Context Note */}
              {resource.reason && resource.reason !== resource.keyTakeaway && (
                <div
                  style={{
                    fontSize: '0.76rem',
                    color: 'var(--text-secondary)',
                    lineHeight: '1.4',
                    marginTop: 4,
                  }}
                >
                  <span style={{ fontWeight: 600, color: 'var(--text-muted)' }}>Why it matters: </span>
                  {resource.reason}
                </div>
              )}
            </div>

            {/* Card Action Bar */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingTop: 10,
                borderTop: '1px dashed var(--border-subtle)',
                marginTop: 4,
                gap: 8,
                flexWrap: 'wrap',
              }}
            >
              <a
                href={resource.url}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn--secondary"
                style={{
                  padding: '5px 12px',
                  fontSize: '0.76rem',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  textDecoration: 'none',
                  color: 'var(--text-primary)',
                  fontWeight: 600,
                }}
              >
                <ExternalLink size={13} color="var(--accent-primary)" />
                <span>Open Documentation</span>
              </a>

              <button
                type="button"
                className="btn btn--secondary"
                onClick={() => handleCopyLink(resource.url, index)}
                style={{
                  padding: '5px 10px',
                  fontSize: '0.74rem',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                  color: isCopied ? 'var(--success)' : 'var(--text-muted)',
                }}
                title="Copy Documentation URL"
              >
                {isCopied ? <Check size={13} /> : <Copy size={13} />}
                <span>{isCopied ? 'Link Copied!' : 'Copy Link'}</span>
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
