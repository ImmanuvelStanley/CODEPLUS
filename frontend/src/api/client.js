/**
 * Dynamic API Base URL resolution:
 * 1. If VITE_API_URL is set, use it.
 * 2. Defaults to relative path '' so Vite proxies requests locally & over LAN.
 * 3. Provides direct backend fallback (port 3000) if proxy fails on mobile WebKit.
 */
const CONFIGURED_API_BASE = import.meta.env.VITE_API_URL || '';

function getDirectBackendBase() {
  if (CONFIGURED_API_BASE) return CONFIGURED_API_BASE;
  if (typeof window !== 'undefined' && window.location) {
    const hostname = window.location.hostname || '127.0.0.1';
    const isLocal = hostname === 'localhost' || hostname === '127.0.0.1' || hostname.startsWith('192.168.') || hostname.startsWith('10.') || hostname.endsWith('.local');
    if (isLocal) {
      return `http://${hostname}:3000`;
    }
    return window.location.origin;
  }
  return 'http://127.0.0.1:3000';
}

/**
 * Universal resilient fetch with automatic direct-backend fallback
 */
async function resilientFetch(endpoint, options = {}) {
  let primaryRes = null;
  // 1. Try relative path (Vite proxy or configured base)
  try {
    primaryRes = await fetch(`${CONFIGURED_API_BASE}${endpoint}`, options);
    if (primaryRes && (primaryRes.ok || primaryRes.status < 500)) {
      return primaryRes;
    }
  } catch (proxyErr) {
    // If running in browser and relative fetch failed (e.g. mobile WebKit proxy issue)
    if (typeof window !== 'undefined') {
      const directUrl = `${getDirectBackendBase()}${endpoint}`;
      try {
        const directRes = await fetch(directUrl, options);
        return directRes;
      } catch {
        throw proxyErr;
      }
    }
    throw proxyErr;
  }

  // If primary returned >= 500 status, try direct backend fallback before giving up
  if (typeof window !== 'undefined' && !CONFIGURED_API_BASE) {
    const directUrl = `${getDirectBackendBase()}${endpoint}`;
    try {
      const directRes = await fetch(directUrl, options);
      if (directRes && (directRes.ok || directRes.status < 500)) {
        return directRes;
      }
    } catch {}
  }

  return primaryRes;
}

/**
 * AI Provider & BYOK (Bring Your Own Key) Settings Management
 */
export function getSavedAiSettings() {
  try {
    const raw = localStorage.getItem('codeplus_ai_settings');
    if (raw) return JSON.parse(raw);
  } catch {}
  return {
    provider: 'groq',
    model: 'openai/gpt-oss-120b',
    apiKey: '',
  };
}

export function saveAiSettings(settings) {
  try {
    localStorage.setItem('codeplus_ai_settings', JSON.stringify(settings));
    window.dispatchEvent(new CustomEvent('codeplus:ai-settings-changed', { detail: settings }));
  } catch {}
}

export function getAiHeaders() {
  const settings = getSavedAiSettings();
  const headers = {};
  if (settings.provider) headers['x-ai-provider'] = settings.provider;
  if (settings.model) headers['x-ai-model'] = settings.model;
  if (settings.apiKey) headers['x-custom-api-key'] = settings.apiKey;
  try {
    const cachedIp = localStorage.getItem('codeplus_device_ip');
    if (cachedIp) headers['x-client-ip'] = cachedIp;
  } catch {}
  return headers;
}

/**
 * Fetch supported languages, review modes, and AI providers from backend metadata.
 */
export async function fetchMeta() {
  try {
    const res = await resilientFetch('/api/meta');
    if (res && res.ok) {
      const data = await res.json();
      return data.data;
    }
  } catch {}
  return null;
}

/**
 * Send code for a standard (non-streaming) AI review.
 */
export async function fetchReview(code, language, reviewMode) {
  try {
    const res = await resilientFetch('/ai/get-review', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...getAiHeaders(),
      },
      body: JSON.stringify({ code, language, reviewMode }),
    });

    if (!res.ok) {
      const errorData = await res.json().catch(() => ({}));
      throw new Error(errorData.error || `Server error: ${res.status}`);
    }

    const data = await res.json();
    if (!data.success) throw new Error(data.error || 'Review failed.');
    return data.data;
  } catch (err) {
    if (err.name !== 'AbortError' && (err.message?.includes('Load failed') || err.message?.includes('Failed to fetch') || err.name === 'TypeError')) {
      throw new Error('Unable to reach the AI review server. Please make sure the backend server is running on the same network.');
    }
    throw err;
  }
}

/**
 * Stream code review via SSE for real-time token display.
 * Automatically falls back to standard fetch if streaming is interrupted on mobile.
 */
export function streamReview(code, language, reviewMode, { onToken, onDone, onError }) {
  const controller = new AbortController();
  let completed = false;

  (async () => {
    try {
      const res = await resilientFetch('/ai/stream-review', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...getAiHeaders(),
        },
        body: JSON.stringify({ code, language, reviewMode }),
        signal: controller.signal,
      });

      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }

      if (!res.body || !res.body.getReader) {
        const fallback = await fetchReview(code, language, reviewMode);
        completed = true;
        onDone?.(fallback);
        return;
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      const processLine = (line) => {
        if (!line.startsWith('data: ')) return;
        try {
          const payload = JSON.parse(line.slice(6));
          if (payload.error) {
            completed = true;
            onError?.(new Error(payload.error));
            return;
          }
          if (payload.done && payload.result) {
            completed = true;
            onDone?.(payload.result);
            return;
          } else if (payload.token) {
            onToken?.(payload.token);
          }
        } catch {
          // Skip unparseable lines
        }
      };

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          processLine(line);
          if (completed) return;
        }
      }

      // Flush and process any remaining data in the buffer
      if (buffer.trim()) {
        const remainingLines = buffer.split('\n');
        for (const line of remainingLines) {
          processLine(line);
          if (completed) return;
        }
      }

      // If stream ended without an explicit done payload, fallback to fetchReview
      if (!completed) {
        const fallback = await fetchReview(code, language, reviewMode);
        completed = true;
        onDone?.(fallback);
      }
    } catch (err) {
      if (err.name !== 'AbortError' && !completed) {
        // Automatically attempt standard fetch fallback if stream failed on mobile WebKit
        try {
          const fallbackData = await fetchReview(code, language, reviewMode);
          completed = true;
          onDone?.(fallbackData);
        } catch (fallbackErr) {
          onError?.(fallbackErr || err);
        }
      }
    }
  })();

  return () => {
    completed = true;
    controller.abort();
  };
}

/**
 * Fetch raw file content from a GitHub URL.
 */
export async function fetchGitHubFile(url) {
  const res = await resilientFetch('/ai/github-import', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ url }),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.success) {
    throw new Error(data.error || `GitHub fetch failed (HTTP ${res.status}).`);
  }

  return data.data || { code: data.code };
}

/**
 * Ask interactive AI code intelligence assistant with agent expertise level.
 */
export async function askCodeAssistant(code, language, question, context = {}, level = 'auto', options = {}) {
  const res = await resilientFetch('/ai/ask-assistant', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...getAiHeaders(),
    },
    body: JSON.stringify({
      code,
      language,
      question,
      context,
      level,
      provider: options.provider,
      model: options.model,
    }),
  });

  if (!res.ok) {
    const errData = await res.json().catch(() => ({}));
    throw new Error(errData.error || `Server error ${res.status}`);
  }

  const data = await res.json();
  if (!data.success) throw new Error(data.error || 'Assistant failed.');
  return data.data;
}

/**
 * Stream interactive AI code intelligence assistant tokens via SSE in real time.
 */
export function streamCodeAssistantApi(code, language, question, context = {}, level = 'auto', { onToken, onDone, onError }, options = {}) {
  const controller = new AbortController();
  let completed = false;

  (async () => {
    try {
      const res = await resilientFetch('/ai/ask-assistant/stream', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...getAiHeaders(),
        },
        body: JSON.stringify({
          code,
          language,
          question,
          context,
          level,
          provider: options.provider,
          model: options.model,
        }),
        signal: controller.signal,
      });

      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }

      if (!res.body || !res.body.getReader) {
        const fallback = await askCodeAssistant(code, language, question, context, level);
        completed = true;
        onDone?.(fallback);
        return;
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed.startsWith('data: ')) continue;
          const jsonStr = trimmed.slice(6);
          try {
            const data = JSON.parse(jsonStr);
            if (data.token) {
              onToken?.(data.token, { level: data.level, personaLevel: data.personaLevel, model: data.model });
            }
            if (data.done) {
              completed = true;
              onDone?.({
                answer: data.fullAnswer || '',
                model: data.model || 'nova-engine',
                level: data.level || 'Senior Engineer',
                personaLevel: data.personaLevel || 'senior',
              });
              return;
            }
          } catch {}
        }
      }

      if (!completed) {
        completed = true;
        onDone?.({ answer: '', model: 'nova-engine', level: 'Senior Engineer', personaLevel: 'senior' });
      }
    } catch (err) {
      if (err.name === 'AbortError') return;
      if (!completed) {
        try {
          const fallback = await askCodeAssistant(code, language, question, context, level);
          completed = true;
          onDone?.(fallback);
        } catch (fbErr) {
          onError?.(fbErr || err);
        }
      }
    }
  })();

  return () => {
    controller.abort();
  };
}


/**
 * Execute or compile code for verification and comparison.
 */
export async function executeCodeApi(code, language, originalCode = '', issues = []) {
  const res = await resilientFetch('/ai/execute-code', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code, language, originalCode, issues }),
  });

  if (!res || !res.ok) {
    const errData = await res?.json().catch(() => ({}));
    throw new Error(errData?.error || `Execution error ${res?.status || 500}`);
  }

  const data = await res.json();
  if (!data.success) throw new Error(data.error || 'Execution failed.');
  return data.data;
}

/**
 * Fetch server health.
 */
export async function checkHealth() {
  const res = await resilientFetch('/health');
  return res.json();
}

/**
 * Persist review and generate shareable permalink.
 */
export async function shareReviewApi({ code, language, reviewMode, result, title }) {
  const res = await resilientFetch('/ai/share', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code, language, reviewMode, result, title }),
  });

  if (!res.ok) {
    const errData = await res.json().catch(() => ({}));
    throw new Error(errData?.error || `Share failed (${res.status})`);
  }

  const data = await res.json();
  if (!data.success) throw new Error(data.error || 'Share failed.');
  return data.data;
}

/**
 * Retrieve a persisted review by its permalink ID.
 */
export async function fetchSharedReviewApi(id) {
  const res = await resilientFetch(`/ai/share/${id}`);
  if (!res.ok) {
    const errData = await res.json().catch(() => ({}));
    throw new Error(errData?.error || `Review not found (${res.status})`);
  }

  const data = await res.json();
  if (!data.success) throw new Error(data.error || 'Failed to load review.');
  return data.data;
}

/**
 * Execute multi-model comparative review and consensus analysis.
 */
export async function compareReviewsApi({ code, language, reviewMode, models, customKeys }) {
  const headers = { 'Content-Type': 'application/json' };
  const res = await resilientFetch('/ai/compare-reviews', {
    method: 'POST',
    headers,
    body: JSON.stringify({ code, language, reviewMode, models, customKeys }),
  });

  if (!res.ok) {
    const errData = await res.json().catch(() => ({}));
    throw new Error(errData?.error || `Multi-model comparison failed (${res.status})`);
  }

  const data = await res.json();
  if (!data.success) throw new Error(data.error || 'Comparison failed.');
  return data.data;
}

/**
 * Fetch detected client device IP and isolation status.
 */
export async function getClientInfoApi() {
  try {
    const res = await resilientFetch('/ai/client-info');
    if (res && res.ok) {
      const data = await res.json();
      if (data?.ip) {
        try {
          localStorage.setItem('codeplus_device_ip', data.ip);
        } catch {}
      }
      return data;
    }
  } catch (err) {
    console.warn('[Client] Could not fetch client info:', err.message);
  }
  return { success: false, ip: '127.0.0.1' };
}

/**
 * Retrieve review history isolated for this client device IP.
 */
export async function fetchHistoryApi(clientIp) {
  try {
    const headers = { ...getAiHeaders() };
    if (clientIp) headers['x-client-ip'] = clientIp;
    const res = await resilientFetch('/ai/history', { headers });
    if (res && res.ok) {
      const data = await res.json();
      return Array.isArray(data.data) ? data.data : [];
    }
  } catch (err) {
    console.warn('[Client] Failed to fetch device history:', err.message);
  }
  return null;
}

/**
 * Persist a review record to the backend isolated under this client device IP.
 */
export async function saveHistoryItemApi(entry, clientIp) {
  try {
    const headers = {
      'Content-Type': 'application/json',
      ...getAiHeaders(),
    };
    if (clientIp) headers['x-client-ip'] = clientIp;
    const res = await resilientFetch('/ai/history', {
      method: 'POST',
      headers,
      body: JSON.stringify(entry),
    });
    if (res && res.ok) {
      const data = await res.json();
      return data.data;
    }
  } catch (err) {
    console.warn('[Client] Failed to persist review to device history:', err.message);
  }
  return null;
}

/**
 * Delete a review record by ID from this device IP's isolated history.
 */
export async function deleteHistoryItemApi(id, clientIp) {
  try {
    const headers = { ...getAiHeaders() };
    if (clientIp) headers['x-client-ip'] = clientIp;
    await resilientFetch(`/ai/history/${id}`, {
      method: 'DELETE',
      headers,
    });
  } catch (err) {
    console.warn('[Client] Failed to delete item from device history:', err.message);
  }
}

/**
 * Clear all review history belonging to this device IP only.
 */
export async function clearHistoryApi(clientIp) {
  try {
    const headers = { ...getAiHeaders() };
    if (clientIp) headers['x-client-ip'] = clientIp;
    await resilientFetch('/ai/history', {
      method: 'DELETE',
      headers,
    });
  } catch (err) {
    console.warn('[Client] Failed to clear device history:', err.message);
  }
}

