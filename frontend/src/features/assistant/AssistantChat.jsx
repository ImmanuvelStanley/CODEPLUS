import '../../styles/assistant.css';
import React, { useState, useEffect, useRef } from 'react';
import { Code2, ShieldCheck, Zap, Sparkles, CheckCircle2, Send, User, Copy, Cpu, GraduationCap, Trash2, Brain, Bug, Globe } from 'lucide-react';
import { askCodeAssistant, streamCodeAssistantApi } from '../../api/client';

import MessageContent from './MessageContent';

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

export default function AssistantChat({ originalCode, language, result, onApplyRefactor }) {
  const [question, setQuestion] = useState('');
  const [chatLog, setChatLog] = useState([]);
  const [isAsking, setIsAsking] = useState(false);

  const containerRef = useRef(null);
  const chatThreadRef = useRef(null);
  const messagesEndRef = useRef(null);

  // Smoothly scroll only within the conversation container (never shift the entire page/window)
  useEffect(() => {
    if (chatThreadRef.current) {
      chatThreadRef.current.scrollTop = chatThreadRef.current.scrollHeight;
    }
  }, [chatLog, isAsking]);

  const handleAsk = async (qText) => {
    const query = qText || question;
    if (!query.trim() || isAsking) return;

    setIsAsking(true);
    const userMsg = { role: 'user', text: query, time: new Date().toLocaleTimeString() };
    const tempId = Date.now();
    const assistantMsg = {
      id: tempId,
      role: 'assistant',
      persona: 'NOVA Intelligence',
      personaLevel: 'senior',
      model: null,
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
      'auto',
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
                    model: meta?.model || msg.model,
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
                    model: finalData.model || msg.model,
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
              'auto'
            );
            setChatLog((prev) =>
              prev.map((msg) =>
                msg.id === tempId
                  ? {
                      ...msg,
                      text: resp.answer || 'Analysis complete.',
                      persona: resp.level || 'Senior Engineer',
                      personaLevel: resp.personaLevel || 'senior',
                      model: resp.model || msg.model,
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
      }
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
                  key={msg.id || i} className={isUser ? 'chat-turn chat-turn--user' : 'chat-turn'}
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
                  key={msg.id || i} className={isUser ? 'chat-turn chat-turn--user' : 'chat-turn'}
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
                key={msg.id || i} className={isUser ? 'chat-turn chat-turn--user' : 'chat-turn'}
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
                          background: '#f0fdf4',
                          color: '#15803d',
                          border: '1px solid #bbf7d0',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 4,
                        }}
                        title="Optimal model chosen by backend intelligence"
                      >
                        <Cpu size={10} />
                        <span>{msg.model}</span>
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
                    <MessageContent content={msg.text} isStreaming={msg.isStreaming} onApplyCode={onApplyRefactor} />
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
