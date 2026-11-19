import React, { useState, useEffect, useMemo } from 'react';
import {
  GitCompare,
  Check,
  X,
  Sparkles,
  Zap,
  Shield,
  Brain,
  Lock,
  Search,
  Star,
  Layers,
  Gauge,
  CheckCircle2,
  AlertCircle,
  SlidersHorizontal,
  Code2,
  Cpu,
  Info,
  CornerDownLeft,
} from 'lucide-react';
import { BRAND_CATALOG } from './ModelSelector';

// Preset configurations with clear benchmarks
const PRESETS = [
  {
    id: 'flagships',
    label: 'Top 3 Flagships',
    icon: Star,
    description: 'Groq GPT-OSS 120B, Claude 3.5 Sonnet & OpenAI GPT-4o',
    models: [
      { provider: 'groq', model: 'openai/gpt-oss-120b', name: 'Groq • GPT-OSS 120B' },
      { provider: 'claude', model: 'claude-3-5-sonnet-20241022', name: 'Claude 3.5 Sonnet' },
      { provider: 'openai', model: 'gpt-4o', name: 'OpenAI • GPT-4o' },
    ],
  },
  {
    id: 'open-source',
    label: 'Open-Source Titans',
    icon: Sparkles,
    description: 'DeepSeek R1 Distill, Groq Qwen 3.8 27B & Local Ollama Qwen Coder',
    models: [
      { provider: 'groq', model: 'deepseek-r1-distill-llama-70b', name: 'Groq • DeepSeek R1 Distill 70B' },
      { provider: 'groq', model: 'qwen/qwen3.8-27b', name: 'Groq • Qwen 3.8 27B' },
      { provider: 'ollama', model: 'qwen2.5-coder:latest', name: 'Local Ollama • Qwen 2.5 Coder' },
    ],
  },
  {
    id: 'all-providers',
    label: 'All 5 Providers',
    icon: Layers,
    description: 'One leading model from Groq, Claude, OpenAI, Gemini & Local Ollama',
    models: [
      { provider: 'groq', model: 'openai/gpt-oss-120b', name: 'Groq • GPT-OSS 120B' },
      { provider: 'claude', model: 'claude-3-5-sonnet-20241022', name: 'Claude 3.5 Sonnet' },
      { provider: 'openai', model: 'gpt-4o', name: 'OpenAI • GPT-4o' },
      { provider: 'gemini', model: 'gemini-2.5-flash', name: 'Gemini 2.5 Flash' },
      { provider: 'ollama', model: 'qwen2.5-coder:latest', name: 'Local Ollama • Qwen 2.5 Coder' },
    ],
  },
  {
    id: 'speed',
    label: 'Speed Champions',
    icon: Gauge,
    description: 'Lightweight models optimized for sub-second code inspection',
    models: [
      { provider: 'groq', model: 'openai/gpt-oss-20b', name: 'Groq • GPT-OSS 20B' },
      { provider: 'claude', model: 'claude-3-5-haiku-20241022', name: 'Claude 3.5 Haiku' },
      { provider: 'openai', model: 'gpt-4o-mini', name: 'OpenAI • GPT-4o Mini' },
    ],
  },
  {
    id: 'reasoning',
    label: 'Deep Reasoning',
    icon: Brain,
    description: 'Specialized for deep architectural auditing & algorithmic math',
    models: [
      { provider: 'groq', model: 'openai/gpt-oss-120b', name: 'Groq • GPT-OSS 120B' },
      { provider: 'groq', model: 'deepseek-r1-distill-llama-70b', name: 'Groq • DeepSeek R1 Distill 70B' },
      { provider: 'openai', model: 'o3-mini', name: 'OpenAI • o3-mini' },
      { provider: 'gemini', model: 'gemini-1.5-pro', name: 'Gemini 1.5 Pro' },
    ],
  },
];

const CATEGORY_TABS = [
  { id: 'all', label: 'All Engines', icon: Layers },
  { id: 'reasoning', label: 'Deep Reasoning', icon: Brain },
  { id: 'code', label: 'Code Specialists', icon: Code2 },
  { id: 'speed', label: 'Speed & Lint', icon: Gauge },
  { id: 'local', label: '100% Private (Local)', icon: Lock },
];

const matchesCategory = (brand, model, cat) => {
  if (cat === 'all') return true;
  if (cat === 'local') return brand.id === 'ollama';
  const tag = (model.tag || '').toLowerCase();
  const purpose = (model.purpose || '').toLowerCase();
  const name = (model.name || '').toLowerCase();
  const speed = (model.speedBadge || '').toLowerCase();
  const id = (model.id || '').toLowerCase();

  if (cat === 'reasoning') {
    return (
      tag.includes('reasoning') ||
      purpose.includes('reasoning') ||
      tag.includes('logic') ||
      purpose.includes('audit') ||
      name.includes('o3') ||
      id.includes('deepseek') ||
      name.includes('deepseek')
    );
  }
  if (cat === 'code') {
    return (
      tag.includes('code') ||
      tag.includes('flagship') ||
      tag.includes('sota') ||
      tag.includes('specialist') ||
      purpose.includes('code') ||
      purpose.includes('refactor') ||
      name.includes('coder') ||
      name.includes('sonnet')
    );
  }
  if (cat === 'speed') {
    return (
      speed.includes('fast') ||
      speed.includes('sub-second') ||
      speed.includes('latency') ||
      speed.includes('instant') ||
      speed.includes('zero latency') ||
      tag.includes('quick') ||
      tag.includes('lint')
    );
  }
  return true;
};

export default function CompareModelModal({
  isOpen,
  onClose,
  selectedModels = [],
  onConfirmComparison,
  reviewMode = 'general',
}) {
  const [selected, setSelected] = useState(selectedModels);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');

  useEffect(() => {
    if (isOpen) {
      setSelected(selectedModels && selectedModels.length >= 2 ? selectedModels : PRESETS[0].models);
      setSearchQuery('');
      setSelectedCategory('all');
    }
  }, [isOpen, selectedModels]);

  const allAvailableModels = useMemo(() => {
    return BRAND_CATALOG.flatMap((b) =>
      b.models.map((m) => ({
        provider: b.id,
        model: m.id,
        name: `${b.brand} • ${m.name}`,
      }))
    );
  }, []);

  const handleStartComparison = () => {
    if (selected.length < 2) return;
    onConfirmComparison(selected);
    onClose();
  };

  // Keyboard accessibility: Escape to close, Ctrl/Cmd + Enter to trigger comparison
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
        if (selected.length >= 2) {
          handleStartComparison();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, selected, onClose]);

  if (!isOpen) return null;

  const isModelChecked = (provider, modelId) => {
    return selected.some((m) => m.provider === provider && m.model === modelId);
  };

  const toggleModel = (provider, modelId, modelName) => {
    const exists = isModelChecked(provider, modelId);
    if (exists) {
      setSelected((prev) => prev.filter((m) => !(m.provider === provider && m.model === modelId)));
    } else {
      setSelected((prev) => [
        ...prev,
        { provider, model: modelId, name: modelName },
      ]);
    }
  };

  const applyPreset = (presetModels) => {
    setSelected(presetModels);
  };

  const selectAll = () => {
    setSelected(allAvailableModels);
  };

  const clearAll = () => {
    setSelected([]);
  };

  const toggleEntireBrand = (brandId) => {
    const brand = BRAND_CATALOG.find((b) => b.id === brandId);
    if (!brand) return;
    const allChecked = brand.models.every((m) => isModelChecked(brand.id, m.id));

    if (allChecked) {
      // Remove all from this brand
      setSelected((prev) => prev.filter((m) => m.provider !== brandId));
    } else {
      // Add all missing from this brand
      const toAdd = brand.models
        .filter((m) => !isModelChecked(brand.id, m.id))
        .map((m) => ({
          provider: brand.id,
          model: m.id,
          name: `${brand.brand} • ${m.name}`,
        }));
      setSelected((prev) => [...prev, ...toAdd]);
    }
  };

  const providerIcons = {
    groq: Zap,
    claude: Shield,
    openai: Brain,
    gemini: Sparkles,
    ollama: Lock,
  };

  const filteredCatalog = BRAND_CATALOG.map((brand) => {
    const q = searchQuery.toLowerCase().trim();
    const filteredModels = brand.models.filter((m) => {
      // 1. Category filter
      const catMatch = matchesCategory(brand, m, selectedCategory);
      if (!catMatch) return false;

      // 2. Search query filter
      if (!q) return true;
      const matchesBrand = brand.brand.toLowerCase().includes(q);
      return (
        matchesBrand ||
        m.name.toLowerCase().includes(q) ||
        (m.purpose && m.purpose.toLowerCase().includes(q)) ||
        (m.tag && m.tag.toLowerCase().includes(q)) ||
        m.id.toLowerCase().includes(q)
      );
    });
    return {
      ...brand,
      models: filteredModels,
    };
  }).filter((brand) => brand.models.length > 0);

  const totalFilteredModels = filteredCatalog.reduce((acc, b) => acc + b.models.length, 0);

  return (
    <div
      className="modal-overlay"
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(15, 23, 42, 0.65)',
        backdropFilter: 'blur(10px)',
        WebkitBackdropFilter: 'blur(10px)',
        zIndex: 999999,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '24px 16px',
        animation: 'fadeIn 0.2s ease',
      }}
    >
      <div
        className="modal-card"
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: 860,
          maxHeight: '94vh',
          backgroundColor: '#ffffff',
          borderRadius: 20,
          boxShadow: '0 25px 60px -15px rgba(15, 23, 42, 0.3), 0 0 0 1px rgba(226, 232, 240, 0.8)',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          animation: 'scaleUp 0.25s cubic-bezier(0.16, 1, 0.3, 1)',
        }}
      >
        {/* Header */}
        <div
          style={{
            padding: '20px 24px',
            borderBottom: '1px solid #e2e8f0',
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            gap: 16,
            background: 'linear-gradient(180deg, #fbfbfe 0%, #f8fafc 100%)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 14, flex: 1, minWidth: 0 }}>
            <div
              style={{
                width: 44,
                height: 44,
                borderRadius: 14,
                background: 'linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#ffffff',
                boxShadow: '0 6px 16px rgba(79, 70, 229, 0.28)',
                flexShrink: 0,
                marginTop: 2,
              }}
            >
              <GitCompare size={22} strokeWidth={2.2} />
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <h2
                  style={{
                    margin: 0,
                    fontSize: '1.20rem',
                    fontWeight: 800,
                    color: '#0f172a',
                    fontFamily: 'var(--font-heading)',
                    letterSpacing: '-0.02em',
                    lineHeight: 1.25,
                  }}
                >
                  Choose Models to Compare
                </h2>
                <span
                  style={{
                    fontSize: '0.68rem',
                    fontWeight: 750,
                    padding: '2px 8px',
                    borderRadius: 999,
                    background: '#e0e7ff',
                    color: '#4338ca',
                    letterSpacing: '0.02em',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {selected.length} Active
                </span>
                {reviewMode && (
                  <span
                    style={{
                      fontSize: '0.68rem',
                      fontWeight: 750,
                      padding: '2px 8px',
                      borderRadius: 999,
                      background: '#f1f5f9',
                      color: '#475569',
                      border: '1px solid #e2e8f0',
                      letterSpacing: '0.02em',
                      whiteSpace: 'nowrap',
                      textTransform: 'uppercase',
                    }}
                  >
                    Focus: {reviewMode}
                  </span>
                )}
              </div>
              <p style={{ margin: '4px 0 0', fontSize: '0.78rem', color: '#64748b', lineHeight: 1.4 }}>
                Benchmark outputs and cross-consensus across {allAvailableModels.length} cutting-edge AI engines.
                <span style={{ color: '#4f46e5', fontWeight: 600, marginLeft: 6 }}>
                  Direct BYOK keys or Server Persona Fallback active (Zero API configuration required).
                </span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            style={{
              background: '#f1f5f9',
              border: 'none',
              color: '#64748b',
              cursor: 'pointer',
              width: 32,
              height: 32,
              borderRadius: 10,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              transition: 'all 0.15s ease',
              flexShrink: 0,
              marginTop: 2,
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = '#e2e8f0';
              e.currentTarget.style.color = '#0f172a';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = '#f1f5f9';
              e.currentTarget.style.color = '#64748b';
            }}
            title="Close modal (Esc)"
          >
            <X size={18} />
          </button>
        </div>

        {/* Search, Categories & Presets Toolbar */}
        <div
          style={{
            padding: '14px 24px',
            background: '#ffffff',
            borderBottom: '1px solid #eef2f6',
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
          }}
        >
          {/* Row 1: Search Box & Category Filter Pills */}
          <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
            <div style={{ position: 'relative', flex: '1 1 280px', minWidth: 240 }}>
              <Search
                size={16}
                color="#94a3b8"
                style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }}
              />
              <input
                type="text"
                placeholder={`Search ${allAvailableModels.length} models (e.g. Claude, GPT-4o, DeepSeek R1)...`}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={{
                  width: '100%',
                  padding: '9px 36px 9px 38px',
                  borderRadius: 10,
                  border: '1.5px solid #e2e8f0',
                  fontSize: '0.82rem',
                  outline: 'none',
                  background: '#f8fafc',
                  color: '#0f172a',
                  boxSizing: 'border-box',
                  transition: 'all 0.15s ease',
                }}
                onFocus={(e) => {
                  e.target.style.background = '#ffffff';
                  e.target.style.borderColor = '#6366f1';
                  e.target.style.boxShadow = '0 0 0 3px rgba(99, 102, 241, 0.12)';
                }}
                onBlur={(e) => {
                  e.target.style.background = '#f8fafc';
                  e.target.style.borderColor = '#e2e8f0';
                  e.target.style.boxShadow = 'none';
                }}
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  style={{
                    position: 'absolute',
                    right: 12,
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: '#e2e8f0',
                    border: 'none',
                    borderRadius: '50%',
                    width: 18,
                    height: 18,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#475569',
                  }}
                  title="Clear search"
                >
                  <X size={12} />
                </button>
              )}
            </div>

            {/* Category Filter Pills */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 5,
                overflowX: 'auto',
                scrollbarWidth: 'none',
                WebkitOverflowScrolling: 'touch',
                flexWrap: 'nowrap',
              }}
            >
              {CATEGORY_TABS.map((cat) => {
                const isActive = selectedCategory === cat.id;
                const TabIcon = cat.icon;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedCategory(cat.id)}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 4,
                      padding: '6px 11px',
                      borderRadius: 8,
                      fontSize: '0.72rem',
                      fontWeight: isActive ? 750 : 600,
                      background: isActive ? '#4f46e5' : '#f8fafc',
                      color: isActive ? '#ffffff' : '#475569',
                      border: isActive ? '1px solid #4f46e5' : '1px solid #e2e8f0',
                      cursor: 'pointer',
                      transition: 'all 0.15s ease',
                      whiteSpace: 'nowrap',
                    }}
                    onMouseEnter={(e) => {
                      if (!isActive) e.currentTarget.style.background = '#eef2ff';
                    }}
                    onMouseLeave={(e) => {
                      if (!isActive) e.currentTarget.style.background = '#f8fafc';
                    }}
                  >
                    <TabIcon size={12} />
                    <span>{cat.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Row 2: Presets & Global Actions */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 12,
              flexWrap: 'wrap',
            }}
          >
            {/* Presets Group */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                flex: '1 1 auto',
                minWidth: 0,
              }}
            >
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                  color: '#64748b',
                  fontSize: '0.70rem',
                  fontWeight: 800,
                  letterSpacing: '0.05em',
                  textTransform: 'uppercase',
                  flexShrink: 0,
                  userSelect: 'none',
                }}
              >
                <SlidersHorizontal size={13} />
                <span>Presets:</span>
              </div>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  overflowX: 'auto',
                  scrollbarWidth: 'none',
                  WebkitOverflowScrolling: 'touch',
                  padding: '2px 0',
                  minWidth: 0,
                  flex: 1,
                }}
              >
                {PRESETS.map((p) => {
                  const isMatch =
                    p.models.length === selected.length &&
                    p.models.every((pm) => selected.some((sm) => sm.provider === pm.provider && sm.model === pm.model));

                  const PresetIcon = p.icon;

                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => applyPreset(p.models)}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 5,
                        padding: '5px 12px',
                        borderRadius: 9999,
                        fontSize: '0.73rem',
                        fontWeight: isMatch ? 750 : 600,
                        background: isMatch
                          ? 'linear-gradient(135deg, #4f46e5 0%, #6366f1 100%)'
                          : '#f8fafc',
                        color: isMatch ? '#ffffff' : '#334155',
                        border: isMatch ? '1px solid #4f46e5' : '1px solid #e2e8f0',
                        cursor: 'pointer',
                        transition: 'all 0.15s ease',
                        boxShadow: isMatch ? '0 2px 8px rgba(79, 70, 229, 0.28)' : '0 1px 2px rgba(0,0,0,0.02)',
                        whiteSpace: 'nowrap',
                        flexShrink: 0,
                      }}
                      title={p.description}
                    >
                      <PresetIcon size={12} strokeWidth={isMatch ? 2.5 : 2} />
                      <span>{p.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Quick Bulk Actions */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                flexShrink: 0,
                marginLeft: 'auto',
              }}
            >
              <button
                type="button"
                onClick={selectAll}
                style={{
                  padding: '5px 12px',
                  borderRadius: 8,
                  fontSize: '0.73rem',
                  fontWeight: 700,
                  background: '#eef2ff',
                  color: '#4338ca',
                  border: '1px solid #c7d2fe',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                  whiteSpace: 'nowrap',
                }}
                onMouseEnter={(e) => (e.currentTarget.style.background = '#e0e7ff')}
                onMouseLeave={(e) => (e.currentTarget.style.background = '#eef2ff')}
              >
                Select All ({allAvailableModels.length})
              </button>
              <button
                type="button"
                onClick={clearAll}
                style={{
                  padding: '5px 12px',
                  borderRadius: 8,
                  fontSize: '0.73rem',
                  fontWeight: 600,
                  background: '#ffffff',
                  color: '#64748b',
                  border: '1px solid #e2e8f0',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                  whiteSpace: 'nowrap',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.borderColor = '#fca5a5';
                  e.currentTarget.style.color = '#dc2626';
                  e.currentTarget.style.background = '#fef2f2';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.borderColor = '#e2e8f0';
                  e.currentTarget.style.color = '#64748b';
                  e.currentTarget.style.background = '#ffffff';
                }}
              >
                Clear
              </button>
            </div>
          </div>

          {/* Row 3: Active Selection Chip Tray */}
          {selected.length > 0 && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                flexWrap: 'wrap',
                padding: '8px 12px',
                background: '#f8fafc',
                borderRadius: 10,
                border: '1px solid #e2e8f0',
                maxHeight: 84,
                overflowY: 'auto',
              }}
            >
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                  fontSize: '0.68rem',
                  fontWeight: 800,
                  color: '#4338ca',
                  textTransform: 'uppercase',
                  letterSpacing: '0.04em',
                  flexShrink: 0,
                }}
              >
                <CheckCircle2 size={13} color="#4f46e5" />
                <span>Staged ({selected.length}):</span>
              </div>

              {selected.map((item) => (
                <span
                  key={`${item.provider}-${item.model}`}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 5,
                    padding: '2px 8px',
                    background: '#eef2ff',
                    color: '#3730a3',
                    borderRadius: 6,
                    fontSize: '0.71rem',
                    fontWeight: 700,
                    border: '1px solid #c7d2fe',
                    boxShadow: '0 1px 2px rgba(79, 70, 229, 0.06)',
                  }}
                >
                  <span>{item.name}</span>
                  <button
                    type="button"
                    onClick={() => toggleModel(item.provider, item.model, item.name)}
                    style={{
                      background: 'transparent',
                      border: 'none',
                      cursor: 'pointer',
                      padding: 0,
                      color: '#6366f1',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      borderRadius: '50%',
                      transition: 'all 0.15s ease',
                    }}
                    onMouseEnter={(e) => (e.currentTarget.style.color = '#dc2626')}
                    onMouseLeave={(e) => (e.currentTarget.style.color = '#6366f1')}
                    title={`Remove ${item.name}`}
                  >
                    <X size={12} strokeWidth={2.5} />
                  </button>
                </span>
              ))}

              <button
                type="button"
                onClick={clearAll}
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: '#94a3b8',
                  fontSize: '0.68rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                  padding: '2px 6px',
                  marginLeft: 'auto',
                  textDecoration: 'underline',
                }}
                onMouseEnter={(e) => (e.currentTarget.style.color = '#ef4444')}
                onMouseLeave={(e) => (e.currentTarget.style.color = '#94a3b8')}
              >
                Clear all
              </button>
            </div>
          )}
        </div>

        {/* Scrollable Model Catalog */}
        <div
          style={{
            padding: '20px 24px',
            overflowY: 'auto',
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            gap: 20,
            background: '#fafbfc',
          }}
        >
          {filteredCatalog.length === 0 ? (
            <div
              style={{
                textAlign: 'center',
                padding: '48px 20px',
                background: '#ffffff',
                borderRadius: 14,
                border: '1px dashed #cbd5e1',
                color: '#64748b',
              }}
            >
              <Search size={32} color="#94a3b8" style={{ margin: '0 auto 12px' }} />
              <p style={{ fontWeight: 750, color: '#0f172a', margin: '0 0 4px', fontSize: '0.94rem' }}>
                No models matching current filters
              </p>
              <p style={{ fontSize: '0.78rem', margin: '0 0 14px' }}>
                Try adjusting your search query, switching categories, or resetting filters.
              </p>
              <button
                type="button"
                className="btn btn--secondary"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedCategory('all');
                }}
                style={{ fontSize: '0.78rem', padding: '6px 16px' }}
              >
                Reset Filters
              </button>
            </div>
          ) : (
            filteredCatalog.map((brand) => {
              const Icon = providerIcons[brand.id] || Zap;
              const checkedInBrand = brand.models.filter((m) => isModelChecked(brand.id, m.id)).length;
              const allBrandChecked = checkedInBrand === brand.models.length && brand.models.length > 0;

              return (
                <div
                  key={brand.id}
                  style={{
                    border: '1px solid #e2e8f0',
                    borderRadius: 14,
                    padding: '16px 18px',
                    background: '#ffffff',
                    boxShadow: '0 1px 3px rgba(0, 0, 0, 0.02)',
                  }}
                >
                  {/* Brand Header */}
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      marginBottom: 14,
                      paddingBottom: 12,
                      borderBottom: '1px solid #f1f5f9',
                      flexWrap: 'wrap',
                      gap: 10,
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 11 }}>
                      <div
                        style={{
                          width: 34,
                          height: 34,
                          borderRadius: 10,
                          background: brand.iconBg || '#f8fafc',
                          color: brand.iconColor || '#4f46e5',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          boxShadow: 'inset 0 0 0 1px rgba(0, 0, 0, 0.05)',
                        }}
                      >
                        <Icon size={17} strokeWidth={2.2} />
                      </div>
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <span style={{ fontSize: '0.94rem', fontWeight: 800, color: '#0f172a', letterSpacing: '-0.01em' }}>
                            {brand.brand}
                          </span>
                          <span
                            style={{
                              fontSize: '0.66rem',
                              fontWeight: 700,
                              padding: '2px 7px',
                              borderRadius: 999,
                              background: brand.badgeBg || '#f1f5f9',
                              color: brand.badgeColor || '#475569',
                            }}
                          >
                            {brand.badge}
                          </span>
                        </div>
                        <div style={{ fontSize: '0.71rem', color: '#64748b', marginTop: 1 }}>
                          {brand.id === 'groq'
                            ? 'LPU Ultra-Fast Inference Cloud (Persona Fallback Ready)'
                            : brand.id === 'claude'
                            ? 'Anthropic Frontier Safety & Architecture Engine'
                            : brand.id === 'openai'
                            ? 'OpenAI Multimodal & Deep Reasoning Suite'
                            : brand.id === 'gemini'
                            ? 'Google DeepMind 1M+ Long-Context Architecture'
                            : 'Air-Gapped Private Local Workstation Hardware'}
                        </div>
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <button
                        type="button"
                        onClick={() => toggleEntireBrand(brand.id)}
                        style={{
                          background: 'transparent',
                          border: 'none',
                          color: '#6366f1',
                          fontSize: '0.70rem',
                          fontWeight: 700,
                          cursor: 'pointer',
                          padding: '2px 6px',
                          borderRadius: 4,
                        }}
                        onMouseEnter={(e) => (e.currentTarget.style.textDecoration = 'underline')}
                        onMouseLeave={(e) => (e.currentTarget.style.textDecoration = 'none')}
                      >
                        {allBrandChecked ? 'Deselect All' : 'Select Provider'}
                      </button>

                      <span
                        style={{
                          fontSize: '0.71rem',
                          fontWeight: 750,
                          padding: '3px 10px',
                          borderRadius: 999,
                          background: allBrandChecked ? '#ecfdf5' : checkedInBrand > 0 ? '#eef2ff' : '#f8fafc',
                          color: allBrandChecked ? '#059669' : checkedInBrand > 0 ? '#4338ca' : '#64748b',
                          border: allBrandChecked ? '1px solid #a7f3d0' : checkedInBrand > 0 ? '1px solid #c7d2fe' : '1px solid #e2e8f0',
                        }}
                      >
                        {checkedInBrand} of {brand.models.length} selected
                      </span>
                    </div>
                  </div>

                  {/* Models Grid for this Brand */}
                  <div className="modal-brand-models-grid">
                    {brand.models.map((m) => {
                      const checked = isModelChecked(brand.id, m.id);
                      const displayName = `${brand.brand} • ${m.name}`;

                      return (
                        <div
                          key={m.id}
                          onClick={() => toggleModel(brand.id, m.id, displayName)}
                          style={{
                            display: 'flex',
                            flexDirection: 'column',
                            justifyContent: 'space-between',
                            minHeight: 88,
                            padding: '12px 14px',
                            borderRadius: 11,
                            border: checked ? '1.5px solid #6366f1' : '1px solid #e2e8f0',
                            background: checked
                              ? 'linear-gradient(135deg, #fdfdff 0%, #f5f3ff 100%)'
                              : '#ffffff',
                            cursor: 'pointer',
                            transition: 'all 0.15s ease',
                            boxShadow: checked
                              ? '0 4px 14px rgba(99, 102, 241, 0.12)'
                              : '0 1px 2px rgba(0, 0, 0, 0.02)',
                            position: 'relative',
                            userSelect: 'none',
                          }}
                          onMouseEnter={(e) => {
                            if (!checked) {
                              e.currentTarget.style.borderColor = '#cbd5e1';
                              e.currentTarget.style.boxShadow = '0 3px 10px rgba(15, 23, 42, 0.05)';
                              e.currentTarget.style.transform = 'translateY(-1px)';
                            }
                          }}
                          onMouseLeave={(e) => {
                            if (!checked) {
                              e.currentTarget.style.borderColor = '#e2e8f0';
                              e.currentTarget.style.boxShadow = '0 1px 2px rgba(0, 0, 0, 0.02)';
                              e.currentTarget.style.transform = 'none';
                            }
                          }}
                        >
                          {/* Top Row: Checkbox, Name, and Badges */}
                          <div>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                                <div
                                  style={{
                                    width: 18,
                                    height: 18,
                                    borderRadius: 5,
                                    border: checked ? '1.5px solid #4f46e5' : '1.5px solid #cbd5e1',
                                    background: checked ? '#4f46e5' : '#ffffff',
                                    color: '#ffffff',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    flexShrink: 0,
                                    transition: 'all 0.15s ease',
                                    boxShadow: checked ? '0 2px 4px rgba(79, 70, 229, 0.3)' : 'none',
                                  }}
                                >
                                  {checked && <Check size={12} strokeWidth={3} />}
                                </div>

                                <div
                                  style={{
                                    fontSize: '0.86rem',
                                    fontWeight: 750,
                                    color: checked ? '#1e1b4b' : '#0f172a',
                                    lineHeight: 1.25,
                                  }}
                                >
                                  {m.name}
                                </div>
                              </div>

                              {/* Specific Metadata Tags */}
                              <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0 }}>
                                {m.tag && (
                                  <span
                                    style={{
                                      fontSize: '0.63rem',
                                      fontWeight: 750,
                                      padding: '2px 6px',
                                      borderRadius: 4,
                                      background: checked ? '#e0e7ff' : '#f1f5f9',
                                      color: checked ? '#3730a3' : '#475569',
                                      letterSpacing: '0.02em',
                                    }}
                                  >
                                    {m.tag}
                                  </span>
                                )}
                                {m.context && (
                                  <span
                                    style={{
                                      fontSize: '0.62rem',
                                      fontWeight: 700,
                                      fontFamily: 'var(--font-mono, monospace)',
                                      padding: '1px 5px',
                                      borderRadius: 4,
                                      background: '#f8fafc',
                                      color: '#64748b',
                                      border: '1px solid #e2e8f0',
                                    }}
                                    title="Context Window Size"
                                  >
                                    {m.context}
                                  </span>
                                )}
                              </div>
                            </div>

                            {/* Purpose Description */}
                            <div
                              style={{
                                fontSize: '0.72rem',
                                color: checked ? '#4338ca' : '#64748b',
                                marginTop: 6,
                                marginLeft: 27,
                                lineHeight: 1.4,
                              }}
                            >
                              {m.purpose}
                            </div>
                          </div>

                          {/* Bottom Row Micro-Spec */}
                          <div
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              marginTop: 10,
                              paddingTop: 8,
                              borderTop: checked ? '1px dashed #c7d2fe' : '1px solid #f1f5f9',
                              marginLeft: 27,
                              fontSize: '0.67rem',
                            }}
                          >
                            <span style={{ color: '#64748b', display: 'flex', alignItems: 'center', gap: 4 }}>
                              <span
                                style={{
                                  width: 5,
                                  height: 5,
                                  borderRadius: '50%',
                                  background: checked ? '#10b981' : '#94a3b8',
                                }}
                              />
                              <span>{m.speedBadge || 'Standard API'}</span>
                            </span>

                            <span
                              style={{
                                fontWeight: 700,
                                color: checked ? '#4f46e5' : '#94a3b8',
                                transition: 'color 0.15s ease',
                              }}
                            >
                              {checked ? 'Selected' : 'Click to select'}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer with Benchmark Consensus Status & Actions */}
        <div
          style={{
            padding: '16px 24px',
            borderTop: '1px solid #e2e8f0',
            background: '#ffffff',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 12,
          }}
        >
          {/* Status on Left */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
            {selected.length >= 2 ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    width: 22,
                    height: 22,
                    borderRadius: '50%',
                    background: '#ecfdf5',
                    color: '#059669',
                  }}
                >
                  <CheckCircle2 size={16} />
                </span>
                <div>
                  <span style={{ fontSize: '0.86rem', fontWeight: 800, color: '#059669' }}>
                    {selected.length} models selected
                  </span>
                  <div style={{ fontSize: '0.70rem', color: '#64748b' }}>
                    Multi-model cross-consensus audit enabled
                  </div>
                </div>
              </div>
            ) : (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    width: 22,
                    height: 22,
                    borderRadius: '50%',
                    background: '#fef2f2',
                    color: '#dc2626',
                  }}
                >
                  <AlertCircle size={16} />
                </span>
                <div>
                  <span style={{ fontSize: '0.84rem', fontWeight: 750, color: '#dc2626' }}>
                    {selected.length === 1 ? '1 model selected' : 'No models selected'}
                  </span>
                  <div style={{ fontSize: '0.70rem', color: '#64748b' }}>
                    Select at least 2 models to compute consensus
                  </div>
                </div>
              </div>
            )}

            {/* High Model Count Advisory */}
            {selected.length > 5 && (
              <div
                style={{
                  fontSize: '0.70rem',
                  color: '#b45309',
                  background: '#fffbeb',
                  padding: '4px 10px',
                  borderRadius: 6,
                  border: '1px solid #fef3c7',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 5,
                }}
              >
                <AlertCircle size={13} />
                <span>Comparing {selected.length} models runs in parallel. 2–5 models is optimal.</span>
              </div>
            )}
          </div>

          {/* Action Buttons on Right */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <button
              type="button"
              className="btn btn--ghost"
              onClick={onClose}
              style={{
                height: 40,
                fontSize: '0.82rem',
                fontWeight: 650,
                padding: '0 16px',
                borderRadius: 10,
                border: '1px solid #e2e8f0',
                background: '#ffffff',
                color: '#475569',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = '#f8fafc';
                e.currentTarget.style.color = '#0f172a';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = '#ffffff';
                e.currentTarget.style.color = '#475569';
              }}
            >
              Cancel (Esc)
            </button>

            <button
              type="button"
              className="btn btn--primary"
              onClick={handleStartComparison}
              disabled={selected.length < 2}
              style={{
                height: 40,
                fontSize: '0.84rem',
                fontWeight: 750,
                padding: '0 22px',
                borderRadius: 10,
                background:
                  selected.length >= 2
                    ? 'linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%)'
                    : '#cbd5e1',
                color: '#ffffff',
                border: 'none',
                boxShadow:
                  selected.length >= 2
                    ? '0 4px 14px rgba(79, 70, 229, 0.35)'
                    : 'none',
                cursor: selected.length >= 2 ? 'pointer' : 'not-allowed',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                transition: 'all 0.15s ease',
              }}
              onMouseEnter={(e) => {
                if (selected.length >= 2) {
                  e.currentTarget.style.transform = 'translateY(-1px)';
                  e.currentTarget.style.boxShadow = '0 6px 18px rgba(79, 70, 229, 0.42)';
                }
              }}
              onMouseLeave={(e) => {
                if (selected.length >= 2) {
                  e.currentTarget.style.transform = 'none';
                  e.currentTarget.style.boxShadow = '0 4px 14px rgba(79, 70, 229, 0.35)';
                }
              }}
              title={selected.length >= 2 ? 'Start comparison (Ctrl + Enter)' : 'Select at least 2 models'}
            >
              <GitCompare size={16} strokeWidth={2.2} />
              <span>Compare Selected Models ({selected.length})</span>
              {selected.length >= 2 && (
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 2,
                    fontSize: '0.66rem',
                    background: 'rgba(255, 255, 255, 0.22)',
                    padding: '2px 5px',
                    borderRadius: 4,
                    marginLeft: 2,
                  }}
                >
                  <CornerDownLeft size={10} />
                  <span>↵</span>
                </span>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
