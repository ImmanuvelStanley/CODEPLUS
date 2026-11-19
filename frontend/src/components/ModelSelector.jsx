import React, { useState, useRef, useEffect } from 'react';
import {
  ChevronDown,
  Check,
  Sparkles,
  Shield,
  Zap,
  Brain,
  Lock,
  Cpu,
} from 'lucide-react';

export const BRAND_CATALOG = [
  {
    id: 'groq',
    brand: 'Groq Cloud',
    badge: 'Ultra-Fast',
    badgeBg: '#ecfdf5',
    badgeColor: '#059669',
    icon: Zap,
    iconColor: '#d97706',
    iconBg: '#fffbeb',
    models: [
      {
        id: 'openai/gpt-oss-120b',
        name: 'GPT-OSS 120B',
        purpose: 'Deep Reasoning & Architecture Audit',
        tag: 'Deep Reasoning',
        context: '128K',
        speedBadge: 'Ultra-Fast',
      },
      {
        id: 'qwen/qwen3.8-27b',
        name: 'Qwen 3.8 27B',
        purpose: 'Code Specialist & Fast Bug Detection',
        tag: 'Code Specialist',
        context: '32K',
        speedBadge: 'Fast Bug Detection',
      },
      {
        id: 'openai/gpt-oss-20b',
        name: 'GPT-OSS 20B',
        purpose: 'Instant Real-Time Linting & Syntax Checks',
        tag: 'Real-Time Lint',
        context: '128K',
        speedBadge: 'Sub-second',
      },
      {
        id: 'llama-3.3-70b-versatile',
        name: 'Llama 3.3 70B',
        purpose: 'Balanced General-Purpose Code Intelligence',
        tag: 'General Intelligence',
        context: '128K',
        speedBadge: 'Balanced',
      },
      {
        id: 'deepseek-r1-distill-llama-70b',
        name: 'DeepSeek R1 Distill 70B',
        purpose: 'Open-Weights SOTA Reasoning & Algorithmic Audit',
        tag: 'Deep Reasoning CoT',
        context: '128K',
        speedBadge: 'Reasoning CoT',
      },
    ],
  },
  {
    id: 'claude',
    brand: 'Anthropic Claude',
    badge: 'Architect Grade',
    badgeBg: '#f5f3ff',
    badgeColor: '#7c3aed',
    icon: Shield,
    iconColor: '#7c3aed',
    iconBg: '#f5f3ff',
    models: [
      {
        id: 'claude-3-5-sonnet-20241022',
        name: 'Claude 3.5 Sonnet',
        purpose: 'SOTA Refactoring & Security Audit',
        tag: 'Flagship SOTA',
        context: '200K',
        speedBadge: 'High Precision',
      },
      {
        id: 'claude-3-5-haiku-20241022',
        name: 'Claude 3.5 Haiku',
        purpose: 'Lightweight & High-Speed Inspection',
        tag: 'Rapid Inspection',
        context: '200K',
        speedBadge: 'Low Latency',
      },
    ],
  },
  {
    id: 'openai',
    brand: 'OpenAI',
    badge: 'Multi-Modal',
    badgeBg: '#eff6ff',
    badgeColor: '#2563eb',
    icon: Brain,
    iconColor: '#2563eb',
    iconBg: '#eff6ff',
    models: [
      {
        id: 'gpt-4o',
        name: 'GPT-4o',
        purpose: 'Omni-Intelligence & Standard Compliance',
        tag: 'Omni Flagship',
        context: '128K',
        speedBadge: 'Balanced',
      },
      {
        id: 'o3-mini',
        name: 'o3-mini',
        purpose: 'Deep Math & Algorithmic Optimization',
        tag: 'Deep Math & Logic',
        context: '128K',
        speedBadge: 'Reasoning CoT',
      },
      {
        id: 'gpt-4o-mini',
        name: 'GPT-4o Mini',
        purpose: 'Defensive Syntax & Quick Sanity Checks',
        tag: 'Quick Checks',
        context: '128K',
        speedBadge: 'Fast',
      },
    ],
  },
  {
    id: 'gemini',
    brand: 'Google Gemini',
    badge: '1M+ Context',
    badgeBg: '#fffbeb',
    badgeColor: '#d97706',
    icon: Sparkles,
    iconColor: '#d97706',
    iconBg: '#fffbeb',
    models: [
      {
        id: 'gemini-2.5-flash',
        name: 'Gemini 2.5 Flash',
        purpose: 'Massive Context & Repository-Wide Scans',
        tag: 'Repo-Wide 1M+',
        context: '1M+',
        speedBadge: 'Ultra-Fast',
      },
      {
        id: 'gemini-1.5-pro',
        name: 'Gemini 1.5 Pro',
        purpose: 'Cross-File Dependency & Architecture Logic',
        tag: 'Cross-File Logic',
        context: '2M',
        speedBadge: 'Complex Analysis',
      },
    ],
  },
  {
    id: 'ollama',
    brand: 'Local Ollama',
    badge: '100% Private',
    badgeBg: '#f1f5f9',
    badgeColor: '#475569',
    icon: Lock,
    iconColor: '#475569',
    iconBg: '#f1f5f9',
    models: [
      {
        id: 'qwen2.5-coder:latest',
        name: 'Qwen 2.5 Coder',
        purpose: 'Specialized Offline Code Intelligence',
        tag: 'Offline Specialized',
        context: '32K',
        speedBadge: 'Zero Latency',
      },
      {
        id: 'deepseek-coder:latest',
        name: 'DeepSeek Coder',
        purpose: 'Local Vulnerability Forensics (Zero Data Leaves Device)',
        tag: 'Air-Gapped Audit',
        context: '64K',
        speedBadge: '100% Private',
      },
    ],
  },
];

export default function ModelSelector({
  activeProvider = 'groq',
  activeModel = 'openai/gpt-oss-120b',
  onSelectModel,
  align = 'right',
  width = 290,
  variant = 'dropdown',
}) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef(null);

  // Find currently active brand and model
  const currentBrand = BRAND_CATALOG.find((b) => b.id === activeProvider) || BRAND_CATALOG[0];
  const currentModel = currentBrand.models.find((m) => m.id === activeModel) || currentBrand.models[0];
  const CurrentIcon = currentBrand.icon;

  useEffect(() => {
    function handleClickOutside(event) {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleModelClick = (providerId, modelId) => {
    if (onSelectModel) {
      onSelectModel(providerId, modelId);
    }
    setIsOpen(false);
  };

  if (variant === 'inline') {
    return (
      <div className="model-selector-inline" style={{ width: '100%', boxSizing: 'border-box' }}>
        {/* Top Header Row: Label & Active Engine Summary */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10, flexWrap: 'wrap', gap: 8 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
            <Cpu size={14} color="var(--accent-primary)" />
            <span style={{ fontSize: '0.74rem', fontWeight: 800, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
              Active AI Intelligence Engine
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span
              style={{
                fontSize: '0.68rem',
                fontWeight: 700,
                padding: '2px 8px',
                borderRadius: 999,
                background: currentBrand.badgeBg,
                color: currentBrand.badgeColor,
                border: `1px solid ${currentBrand.badgeColor}33`,
              }}
            >
              {currentBrand.brand} • {currentBrand.badge}
            </span>
          </div>
        </div>

        {/* 1. Provider Tabs */}
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 10 }}>
          {BRAND_CATALOG.map((brand) => {
            const isBrandActive = activeProvider === brand.id;
            return (
              <button
                key={brand.id}
                type="button"
                onClick={() => handleModelClick(brand.id, brand.models[0].id)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  padding: '6px 13px',
                  borderRadius: 'var(--radius-sm, 6px)',
                  fontSize: '0.76rem',
                  fontWeight: isBrandActive ? 800 : 600,
                  background: isBrandActive ? 'rgba(79, 70, 229, 0.12)' : '#ffffff',
                  border: isBrandActive ? '1.5px solid var(--accent-primary)' : '1px solid var(--border-subtle)',
                  color: isBrandActive ? 'var(--accent-primary)' : 'var(--text-secondary)',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                  boxShadow: isBrandActive ? '0 2px 6px rgba(79, 70, 229, 0.15)' : 'none',
                }}
              >
                <span>{brand.brand}</span>
              </button>
            );
          })}
        </div>

        {/* 2. Model Cards for Selected Provider */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 8 }}>
          {currentBrand.models.map((model) => {
            const isSelected = activeModel === model.id;
            return (
              <button
                key={model.id}
                type="button"
                onClick={() => handleModelClick(currentBrand.id, model.id)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '8px 12px',
                  borderRadius: 'var(--radius-sm, 6px)',
                  fontSize: '0.74rem',
                  background: isSelected ? 'var(--accent-primary)' : '#ffffff',
                  color: isSelected ? '#ffffff' : 'var(--text-primary)',
                  border: isSelected ? '1.5px solid var(--accent-primary)' : '1px solid var(--border-subtle)',
                  cursor: 'pointer',
                  textAlign: 'left',
                  transition: 'all 0.15s ease',
                  boxShadow: isSelected ? '0 2px 8px rgba(79, 70, 229, 0.25)' : '0 1px 2px rgba(0,0,0,0.03)',
                }}
              >
                <div style={{ minWidth: 0, paddingRight: 6 }}>
                  <div style={{ fontWeight: 800, fontSize: '0.78rem' }}>
                    {model.name}
                  </div>
                  <div style={{ fontSize: '0.67rem', opacity: isSelected ? 0.9 : 0.65, marginTop: 1 }}>
                    {model.purpose}
                  </div>
                </div>
                {isSelected && (
                  <div
                    style={{
                      width: 18,
                      height: 18,
                      borderRadius: '50%',
                      background: '#ffffff',
                      color: 'var(--accent-primary)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    <Check size={11} strokeWidth={3} />
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div
      className="selector-section"
      ref={containerRef}
      style={{
        position: 'relative',
        width: width,
        maxWidth: '100%',
        boxSizing: 'border-box',
      }}
    >
      <div
        className="selector-label-row"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          width: '100%',
          marginBottom: 6,
          boxSizing: 'border-box',
        }}
      >
        <label className="selector-label" style={{ margin: 0 }}>AI Intelligence Model</label>
        <span
          className="selector-hint-3d"
          style={{ background: currentBrand.badgeBg, color: currentBrand.badgeColor }}
        >
          {currentBrand.badge}
        </span>
      </div>

      {/* Main Trigger Button */}
      <button
        type="button"
        className="lang-custom-trigger"
        onClick={() => setIsOpen(!isOpen)}
        style={{
          width: '100%',
          minWidth: 'unset',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0 12px',
          background: '#ffffff',
          border: isOpen ? '1.5px solid var(--accent-primary)' : '1px solid var(--border-subtle)',
          borderRadius: 'var(--radius-sm)',
          height: 42,
          cursor: 'pointer',
          boxShadow: isOpen ? '0 0 0 3px rgba(79, 70, 229, 0.15), var(--shadow-3d-sm)' : 'var(--shadow-3d-sm)',
          transition: 'all var(--transition-tactile)',
          boxSizing: 'border-box',
        }}
        title="Select AI Model and Purpose for Code Review"
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 9, minWidth: 0, flex: 1, overflow: 'hidden' }}>
          <div
            style={{
              width: 24,
              height: 24,
              borderRadius: 6,
              background: currentBrand.iconBg,
              color: currentBrand.iconColor,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <CurrentIcon size={14} />
          </div>
          <div style={{ textAlign: 'left', lineHeight: 1.25, minWidth: 0, flex: 1, overflow: 'hidden' }}>
            <div
              style={{
                fontSize: '0.84rem',
                fontWeight: 800,
                color: 'var(--text-primary)',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              {currentModel.name}
            </div>
            <div
              style={{
                fontSize: '0.68rem',
                color: 'var(--text-muted)',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              {currentModel.purpose}
            </div>
          </div>
        </div>

        <ChevronDown
          size={15}
          color="var(--text-muted)"
          style={{
            transition: 'transform 0.2s ease',
            transform: isOpen ? 'rotate(180deg)' : 'none',
            marginLeft: 8,
            flexShrink: 0,
          }}
        />
      </button>

      {/* Dropdown Menu - Perfectly Aligned Brands & Models */}
      {isOpen && (
        <div
          className="lang-dropdown-panel"
          style={{
            width: 400,
            maxWidth: 'min(400px, calc(100vw - 32px))',
            position: 'absolute',
            top: 'calc(100% + 8px)',
            right: align === 'right' ? 0 : 'auto',
            left: align === 'right' ? 'auto' : 0,
            transformOrigin: align === 'right' ? 'top right' : 'top left',
            zIndex: 99999,
            padding: 12,
            backgroundColor: '#ffffff',
            opacity: 1,
            maxHeight: 520,
            overflowY: 'auto',
            background: '#ffffff',
            backdropFilter: 'none',
            border: '1px solid var(--border-subtle)',
            borderRadius: 'var(--radius-md)',
            boxShadow: '0 20px 50px -6px rgba(15, 23, 42, 0.22), 0 10px 24px -4px rgba(79, 70, 229, 0.18)',
            boxSizing: 'border-box',
          }}
        >
          {/* Header Title */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: 10,
              paddingBottom: 8,
              borderBottom: '1px solid var(--border-subtle)',
            }}
          >
            <span style={{ fontSize: '0.72rem', fontWeight: 800, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
              Select Model & Specialized Purpose
            </span>
            <span style={{ fontSize: '0.68rem', fontWeight: 700, color: 'var(--accent-primary)' }}>
              13 Models Available
            </span>
          </div>

          {/* Grouped Brands & Models */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {BRAND_CATALOG.map((brand) => {
              const BrandIcon = brand.icon;
              return (
                <div
                  key={brand.id}
                  style={{
                    background: '#f8fafc',
                    border: '1px solid #e2e8f0',
                    borderRadius: 'var(--radius-sm)',
                    overflow: 'hidden',
                  }}
                >
                  {/* Brand Header */}
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '7px 12px',
                      background: '#f1f5f9',
                      borderBottom: '1px solid #e2e8f0',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center' }}>
                      <span style={{ fontSize: '0.78rem', fontWeight: 800, color: 'var(--text-primary)' }}>
                        {brand.brand}
                      </span>
                    </div>

                    <span
                      style={{
                        fontSize: '0.62rem',
                        fontWeight: 700,
                        padding: '1.5px 6px',
                        borderRadius: 999,
                        background: brand.badgeBg,
                        color: brand.badgeColor,
                        textTransform: 'uppercase',
                        letterSpacing: '0.04em',
                      }}
                    >
                      {brand.badge}
                    </span>
                  </div>

                  {/* Models list under this brand */}
                  <div style={{ display: 'flex', flexDirection: 'column', padding: '4px' }}>
                    {brand.models.map((model) => {
                      const isSelected = activeProvider === brand.id && activeModel === model.id;
                      return (
                        <button
                          key={model.id}
                          type="button"
                          onClick={() => handleModelClick(brand.id, model.id)}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            padding: '8px 10px',
                            borderRadius: '6px',
                            border: isSelected ? '1px solid var(--accent-primary)' : '1px solid transparent',
                            background: isSelected ? 'rgba(79, 70, 229, 0.08)' : 'transparent',
                            cursor: 'pointer',
                            textAlign: 'left',
                            width: '100%',
                            transition: 'all 0.15s ease',
                          }}
                          onMouseEnter={(e) => {
                            if (!isSelected) e.currentTarget.style.background = '#ffffff';
                          }}
                          onMouseLeave={(e) => {
                            if (!isSelected) e.currentTarget.style.background = 'transparent';
                          }}
                        >
                          <div style={{ minWidth: 0, paddingRight: 8 }}>
                            <div
                              style={{
                                fontSize: '0.82rem',
                                fontWeight: 700,
                                color: isSelected ? 'var(--accent-primary)' : 'var(--text-primary)',
                                fontFamily: 'var(--font-sans)',
                              }}
                            >
                              {model.name}
                            </div>
                            <div
                              style={{
                                fontSize: '0.71rem',
                                color: isSelected ? '#4338ca' : 'var(--text-secondary)',
                                lineHeight: 1.3,
                                marginTop: 1,
                              }}
                            >
                              {model.purpose}
                            </div>
                          </div>

                          {isSelected && (
                            <div
                              style={{
                                width: 20,
                                height: 20,
                                borderRadius: '50%',
                                background: 'var(--accent-primary)',
                                color: '#ffffff',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                flexShrink: 0,
                                boxShadow: '0 2px 6px rgba(79, 70, 229, 0.35)',
                              }}
                            >
                              <Check size={12} strokeWidth={3} />
                            </div>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
