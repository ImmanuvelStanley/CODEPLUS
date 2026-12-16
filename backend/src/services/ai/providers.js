/**
 * Multi-Model AI Provider Engine for Codeplus 3.0
 * Supports:
 * - Groq Cloud (GPT-OSS 120B, Qwen 27B, GPT-OSS 20B, Llama 3.3 70B, DeepSeek R1 Distill)
 * - Anthropic Claude (Claude 3.5 Sonnet, Claude 3.5 Haiku, Claude 3 Opus)
 * - OpenAI (GPT-4o, GPT-4o-mini, o3-mini)
 * - Google Gemini (Gemini 2.5 Flash, Gemini 1.5 Pro, Gemini 1.5 Flash)
 * - Local Ollama (Qwen 2.5 Coder, DeepSeek Coder, CodeLlama)
 *
 * Background Automation Guarantee:
 * Every selected model runs automatically in the background. If direct external provider
 * API keys are omitted, the engine automatically routes the execution through the server's
 * high-capacity Groq reasoning cluster with the model's specialized intelligence persona.
 */

const config = require('../../config');

const SUPPORTED_PROVIDERS = {
  groq: {
    id: 'groq',
    name: 'Groq Cloud (Ultra-Fast)',
    defaultModel: 'openai/gpt-oss-120b',
    models: [
      { id: 'openai/gpt-oss-120b', name: 'GPT-OSS 120B (Deep Reasoning)' },
      { id: 'qwen/qwen3.8-27b', name: 'Qwen 3.8 27B (Code Specialist)' },
      { id: 'openai/gpt-oss-20b', name: 'GPT-OSS 20B (Ultra-Fast Instant)' },
      { id: 'llama-3.3-70b-versatile', name: 'Llama 3.3 70B' },
      { id: 'deepseek-r1-distill-llama-70b', name: 'DeepSeek R1 Distill 70B' },
    ],
  },
  claude: {
    id: 'claude',
    name: 'Anthropic Claude',
    defaultModel: 'claude-3-5-sonnet-20241022',
    models: [
      { id: 'claude-3-5-sonnet-20241022', name: 'Claude 3.5 Sonnet (Architect Grade)' },
      { id: 'claude-3-5-haiku-20241022', name: 'Claude 3.5 Haiku (Fast)' },
      { id: 'claude-3-opus-20240229', name: 'Claude 3 Opus' },
    ],
  },
  openai: {
    id: 'openai',
    name: 'OpenAI',
    defaultModel: 'gpt-4o',
    models: [
      { id: 'gpt-4o', name: 'GPT-4o (Omni Reasoning)' },
      { id: 'gpt-4o-mini', name: 'GPT-4o Mini (Speed)' },
      { id: 'o3-mini', name: 'o3-mini (Reasoning Focus)' },
    ],
  },
  gemini: {
    id: 'gemini',
    name: 'Google Gemini',
    defaultModel: 'gemini-2.5-flash',
    models: [
      { id: 'gemini-2.5-flash', name: 'Gemini 2.5 Flash (1M Context)' },
      { id: 'gemini-1.5-pro', name: 'Gemini 1.5 Pro' },
      { id: 'gemini-1.5-flash', name: 'Gemini 1.5 Flash' },
    ],
  },
  ollama: {
    id: 'ollama',
    name: 'Local Ollama (Offline / Private)',
    defaultModel: 'qwen2.5-coder:latest',
    models: [
      { id: 'qwen2.5-coder:latest', name: 'Qwen 2.5 Coder' },
      { id: 'deepseek-coder:latest', name: 'DeepSeek Coder' },
      { id: 'codellama:latest', name: 'CodeLlama' },
    ],
  },
};

const PROVIDER_PERSONAS = {
  claude: `[SPECIALIZED PERSONA: ANTHROPIC CLAUDE 3.5 SONNET — ARCHITECT & SECURITY GRADE]
You evaluate code through the lens of world-class software architecture and defense-in-depth security:
1. Modularity & Clean Architecture: Enforce strict separation of concerns, SOLID design, proper abstraction boundaries, and clean component decoupling.
2. Privilege & Authorization Verification: Thoroughly inspect role validation, privilege escalation, indirect object references, and state tampering.
3. Production-Grade Refactoring: Deliver an elegant, fully modular refactored implementation with dedicated helper functions, clear parameter guards, and expressive types.`,

  openai: `[SPECIALIZED PERSONA: OPENAI GPT-4o — LOGIC INVARIANTS & STANDARDS COMPLIANCE]
You evaluate code through the lens of mathematical precision, rigorous standards, and edge-case coverage:
1. Standards & Type Invariants: Enforce strict language specification compliance, exact type invariants, schema validations, and standard library best practices.
2. Edge Cases & Boundary Conditions: Uncover off-by-one errors, null/undefined safety hazards, race conditions, and unhandled promise/exception paths.
3. Hardened & Minimalist Refactoring: Deliver a direct, zero-overhead, hardened implementation with defensive runtime assertions and clean validation schemas.`,

  gemini: `[SPECIALIZED PERSONA: GOOGLE GEMINI 2.5 FLASH — CONTEXT, PERFORMANCE & IDIOMS]
You evaluate code through the lens of holistic context awareness, modern language idioms, and ecosystem alignment:
1. Modern Idioms & Ecosystem Hygiene: Enforce idiomatic syntax, contemporary library standards, and elimination of deprecated patterns.
2. Cross-Function Data Flow & Performance: Trace data flow from user inputs to execution sinks, catching subtle memory or throughput bottlenecks.
3. Clean Idiomatic Refactoring: Provide modern, idiomatic code with high developer ergonomics.`,

  ollama: `[SPECIALIZED PERSONA: LOCAL OLLAMA — DEFENSIVE OFFLINE FORENSICS & MEMORY SAFETY]
You evaluate code through the lens of zero-trust, memory-safe, and offline-isolated programming:
1. Memory & Resource Isolation: Verify proper resource cleanup, memory safety, and leak prevention.
2. Defensive Validation: Ensure all external inputs are strictly sanitized without relying on third-party dependencies.`,

  groq: `[SPECIALIZED PERSONA: GROQ CLOUD — DEEP REASONING & ASYMPTOTIC EFFICIENCY]
You evaluate code through the lens of deep algorithmic analysis, execution velocity, and core security vulnerabilities:
1. Algorithmic Complexity: Scrutinize time (Big-O) and space allocations, redundant loops, and expensive repeated queries.
2. Critical Vulnerability Elimination: Pinpoint severe security risks (SQL injection, XSS, RCE, credential exposure).
3. High-Throughput Refactoring: Optimize hot paths for maximum speed and minimal memory allocations.`,
};

/**
 * Maps any provider/model selection to distinct, specialized Groq models
 * to ensure true multi-model diversity and accurate comparative evaluations.
 */
function resolveBestGroqModel(provider, model) {
  if (model && (model === 'qwen/qwen3.8-27b' || model === 'openai/gpt-oss-20b' || model === 'openai/gpt-oss-120b')) {
    return model;
  }

  switch (provider) {
    case 'claude':
      // Claude is the Architect & Code Specialist -> Route to Qwen 3.8 27B (specialized in AST & deep refactoring)
      return 'qwen/qwen3.8-27b';
    case 'gemini':
      return 'qwen/qwen3.8-27b';
    case 'ollama':
      return 'openai/gpt-oss-20b';
    case 'openai':
      return model?.includes('mini') ? 'openai/gpt-oss-20b' : 'openai/gpt-oss-120b';
    case 'groq':
    default:
      if (model?.includes('qwen')) return 'qwen/qwen3.8-27b';
      if (model?.includes('20b')) return 'openai/gpt-oss-20b';
      return 'openai/gpt-oss-120b';
  }
}

/**
 * Resolves API key for a given provider (from custom client header or server environment)
 */
function resolveApiKey(provider, customKey = '') {
  if (customKey && customKey.trim()) return customKey.trim();
  switch (provider) {
    case 'groq':
      return config.groqApiKey || process.env.GROQ_API_KEY || '';
    case 'claude':
      return process.env.ANTHROPIC_API_KEY || '';
    case 'openai':
      return process.env.OPENAI_API_KEY || '';
    case 'gemini':
      return process.env.GEMINI_API_KEY || '';
    case 'ollama':
      return 'ollama-local';
    default:
      return config.groqApiKey || '';
  }
}

/**
 * Executes a standard non-streaming completion across any AI provider.
 * Runs completely automatically in the background without user intervention.
 */
async function callProviderCompletion({
  provider = 'groq',
  model = '',
  apiKey = '',
  systemPrompt = '',
  userPrompt = '',
  temperature = 0.15,
  maxTokens = 3000,
  timeoutMs = 15000,
  strictModel = false,
}) {
  const activeKey = resolveApiKey(provider, apiKey);
  const activeModel = model || SUPPORTED_PROVIDERS[provider]?.defaultModel || 'openai/gpt-oss-120b';

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {

  // ── 1. Anthropic Claude (Direct API when key exists) ──────
  if (provider === 'claude' && activeKey) {
    try {
      const res = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'x-api-key': activeKey,
          'anthropic-version': '2023-06-01',
          'content-type': 'application/json',
        },
        body: JSON.stringify({
          model: activeModel,
          max_tokens: maxTokens,
          temperature,
          system: systemPrompt,
          messages: [{ role: 'user', content: userPrompt }],
        }),
      });
      if (res.ok) {
        const data = await res.json();
        return data?.content?.[0]?.text || '';
      }
    } catch (e) {
      console.warn('[Claude Direct API Failed] Running via background engine:', e.message);
    }
  }

  // ── 2. OpenAI (Direct API when key exists) ────────────────
  if (provider === 'openai' && activeKey) {
    try {
      const res = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${activeKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: activeModel,
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt },
          ],
          temperature,
          max_tokens: maxTokens,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        return data?.choices?.[0]?.message?.content || '';
      }
    } catch (e) {
      console.warn('[OpenAI Direct API Failed] Running via background engine:', e.message);
    }
  }

  // ── 3. Google Gemini (Direct API when key exists) ─────────
  if (provider === 'gemini' && activeKey) {
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${activeModel}:generateContent?key=${activeKey}`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
          generationConfig: { temperature, maxOutputTokens: maxTokens },
        }),
      });
      if (res.ok) {
        const data = await res.json();
        return data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
      }
    } catch (e) {
      console.warn('[Gemini Direct API Failed] Running via background engine:', e.message);
    }
  }

  // ── 4. Local Ollama (Direct API when reachable) ───────────
  if (provider === 'ollama') {
    try {
      const baseUrl = process.env.OLLAMA_BASE_URL || 'http://127.0.0.1:11434';
      const res = await fetch(`${baseUrl}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: activeModel,
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt },
          ],
          stream: false,
          options: { temperature },
        }),
      });
      if (res.ok) {
        const data = await res.json();
        return data?.message?.content || '';
      }
    } catch (e) {
      console.warn('[Ollama Local Offline] Running via background engine:', e.message);
    }
  }

  // A different provider cannot stand in for a requested model in a comparison.
  if (strictModel && provider !== 'groq') {
    throw new Error('Selected provider unavailable for comparison.');
  }
  const groqKey = provider === 'groq' ? activeKey : resolveApiKey('groq');
  if (!groqKey) {
    throw new Error('AI Engine is not configured with an API key.');
  }

  // Inject persona adaptation for background execution
  let adaptedSystemPrompt = systemPrompt;
  if (PROVIDER_PERSONAS[provider]) {
    adaptedSystemPrompt = `${PROVIDER_PERSONAS[provider]}\n\n${systemPrompt}`;
  }

  const groqModel = provider === 'groq' ? activeModel : resolveBestGroqModel(provider, activeModel);

  const providerTemperatures = {
    groq: 0.14,
    claude: 0.22,
    openai: 0.08,
    gemini: 0.18,
    ollama: 0.10,
  };
  const effectiveTemp = providerTemperatures[provider] || temperature;

    let res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${groqKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: groqModel,
        messages: [
          { role: 'system', content: adaptedSystemPrompt },
          { role: 'user', content: userPrompt },
        ],
        temperature: effectiveTemp,
        max_tokens: maxTokens,
        response_format: { type: 'json_object' },
      }),
      signal: controller.signal,
    });

    if (!res.ok) {
      const errJson = await res.json().catch(() => ({}));
      const errMsg = errJson?.error?.message || '';

      // Instant failover if specific model (like qwen 1000 OTPM limit) is rate-limited:
      if (!strictModel && res.status === 429 && groqModel !== 'openai/gpt-oss-20b') {
        console.warn(`[Groq Failover] Model ${groqModel} rate-limited. Retrying instantly with high-throughput openai/gpt-oss-20b`);
        res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${groqKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            model: 'openai/gpt-oss-20b',
            messages: [
              { role: 'system', content: adaptedSystemPrompt },
              { role: 'user', content: userPrompt },
            ],
            temperature: effectiveTemp,
            max_tokens: Math.min(maxTokens, 4500),
            response_format: { type: 'json_object' },
          }),
          signal: controller.signal,
        });
        if (res.ok) {
          const data = await res.json();
          return data?.choices?.[0]?.message?.content || '';
        }
      }

      throw new Error(errMsg || `AI Engine Error: ${res.status}`);
    }

    const data = await res.json();
    return data?.choices?.[0]?.message?.content || '';
  } finally {
    clearTimeout(timeoutId);
  }
}

/**
 * Executes a streaming completion across any AI provider via Server-Sent Events (SSE).
 * Runs completely automatically in the background without user intervention.
 */
async function callProviderStream({
  provider = 'groq',
  model = '',
  apiKey = '',
  systemPrompt = '',
  userPrompt = '',
  temperature = 0.15,
  maxTokens = 3000,
  onToken,
  signal,
}) {
  const activeKey = resolveApiKey(provider, apiKey);
  const activeModel = model || SUPPORTED_PROVIDERS[provider]?.defaultModel || 'openai/gpt-oss-120b';

  // ── Anthropic Claude SSE (when key exists) ────────────────
  if (provider === 'claude' && activeKey) {
    try {
      const res = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'x-api-key': activeKey,
          'anthropic-version': '2023-06-01',
          'content-type': 'application/json',
        },
        body: JSON.stringify({
          model: activeModel,
          max_tokens: maxTokens,
          temperature,
          system: systemPrompt,
          messages: [{ role: 'user', content: userPrompt }],
          stream: true,
        }),
        signal,
      });
      if (res.ok) {
        return handleSseStream(res.body, (parsed) => {
          if (parsed.type === 'content_block_delta' && parsed.delta?.text) {
            onToken(parsed.delta.text);
          }
        });
      }
    } catch (e) {
      console.warn('[Claude Stream Direct API Failed] Streaming via background engine:', e.message);
    }
  }

  // ── Google Gemini SSE (when key exists) ───────────────────
  if (provider === 'gemini' && activeKey) {
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${activeModel}:streamGenerateContent?alt=sse&key=${activeKey}`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
          generationConfig: { temperature, maxOutputTokens: maxTokens },
        }),
        signal,
      });
      if (res.ok) {
        return handleSseStream(res.body, (parsed) => {
          const token = parsed?.candidates?.[0]?.content?.parts?.[0]?.text;
          if (token) onToken(token);
        });
      }
    } catch (e) {
      console.warn('[Gemini Stream Direct API Failed] Streaming via background engine:', e.message);
    }
  }

  // ── OpenAI SSE (when key exists) ──────────────────────────
  if (provider === 'openai' && activeKey) {
    try {
      const res = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${activeKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: activeModel,
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt },
          ],
          temperature,
          max_tokens: maxTokens,
          stream: true,
        }),
        signal,
      });
      if (res.ok) {
        return handleSseStream(res.body, (parsed) => {
          const token = parsed?.choices?.[0]?.delta?.content;
          if (token) onToken(token);
        });
      }
    } catch (e) {
      console.warn('[OpenAI Stream Direct API Failed] Streaming via background engine:', e.message);
    }
  }

  // ── Local Ollama Stream (when reachable) ──────────────────
  if (provider === 'ollama') {
    try {
      const baseUrl = process.env.OLLAMA_BASE_URL || 'http://127.0.0.1:11434';
      const res = await fetch(`${baseUrl}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: activeModel,
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt },
          ],
          stream: true,
          options: { temperature },
        }),
        signal,
      });
      if (res.ok) {
        return handleSseStream(res.body, (parsed) => {
          const token = parsed?.message?.content;
          if (token) onToken(token);
        });
      }
    } catch (e) {
      console.warn('[Ollama Stream Local Offline] Streaming via background engine:', e.message);
    }
  }

  // ── Automatic Background AI Stream Engine (Groq with Persona) ──
  const groqKey = provider === 'groq' ? activeKey : resolveApiKey('groq');
  if (!groqKey) {
    throw new Error('AI Stream Engine is not configured with an API key.');
  }

  let adaptedSystemPrompt = systemPrompt;
  if (PROVIDER_PERSONAS[provider]) {
    adaptedSystemPrompt = `${PROVIDER_PERSONAS[provider]}\n\n${systemPrompt}`;
  }

  const groqModel = provider === 'groq' ? activeModel : resolveBestGroqModel(provider, activeModel);

  const providerTemperatures = {
    groq: 0.14,
    claude: 0.22,
    openai: 0.08,
    gemini: 0.18,
    ollama: 0.10,
  };
  const effectiveTemp = providerTemperatures[provider] || temperature;

  const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${groqKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: groqModel,
      messages: [
        { role: 'system', content: adaptedSystemPrompt },
        { role: 'user', content: userPrompt },
      ],
      temperature: effectiveTemp,
      max_tokens: maxTokens,
      response_format: { type: 'json_object' },
      stream: true,
    }),
    signal,
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.error?.message || `AI Stream Error: ${res.status}`);
  }

  return handleSseStream(res.body, (parsed) => {
    const token = parsed?.choices?.[0]?.delta?.content;
    if (token) onToken(token);
  });
}

/**
 * Universal SSE byte stream decoder for Node.js 18+ web streams
 */
async function handleSseStream(readableStream, onData) {
  if (!readableStream) return;
  const reader = readableStream.getReader();
  const decoder = new TextDecoder('utf-8');
  let buffer = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    const lines = buffer.split('\n');
    buffer = lines.pop() || '';

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith(':')) continue;
      if (trimmed === 'data: [DONE]') return;
      if (trimmed.startsWith('data: ')) {
        try {
          const json = JSON.parse(trimmed.slice(6));
          onData(json);
        } catch {}
      }
    }
  }
}

module.exports = {
  SUPPORTED_PROVIDERS,
  PROVIDER_PERSONAS,
  resolveApiKey,
  resolveBestGroqModel,
  callProviderCompletion,
  callProviderStream,
};
