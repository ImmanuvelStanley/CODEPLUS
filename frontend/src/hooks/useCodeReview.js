import { useState, useCallback, useRef, useEffect } from 'react';
import {
  getSavedAiSettings,
  streamReview,
  getClientInfoApi,
  fetchHistoryApi,
  saveHistoryItemApi,
  deleteHistoryItemApi,
  clearHistoryApi,
} from '../api/client';

const BASE_HISTORY_KEY = 'ai_code_reviewer_history';
const MAX_HISTORY = 30;

function getStorageKey(clientIp) {
  const safe = (clientIp || '127.0.0.1').replace(/[^a-zA-Z0-9_.-]/g, '_');
  return `${BASE_HISTORY_KEY}_${safe}`;
}

/**
 * Load review history from localStorage partitioned by client device IP.
 */
function loadHistory(clientIp) {
  try {
    if (clientIp) {
      const raw = localStorage.getItem(getStorageKey(clientIp));
      if (raw) return JSON.parse(raw);
    }
    // Fallback to general storage key for backwards compatibility
    const legacyRaw = localStorage.getItem(BASE_HISTORY_KEY);
    return legacyRaw ? JSON.parse(legacyRaw) : [];
  } catch {
    return [];
  }
}

/**
 * Save review history to localStorage partitioned by client device IP.
 */
function saveHistory(clientIp, history) {
  try {
    const key = getStorageKey(clientIp);
    localStorage.setItem(key, JSON.stringify(history.slice(0, MAX_HISTORY)));
  } catch {
    // Storage full — silently ignore
  }
}

/**
 * Custom hook managing the entire code review lifecycle:
 * - Loading/error state
 * - Streaming tokens
 * - Review result
 * - Mode switching with in-memory caching
 * - Review history grouped by client IP
 */
export function useCodeReview() {
  const [clientIp, setClientIp] = useState(() => {
    try {
      return localStorage.getItem('codeplus_device_ip') || '';
    } catch {
      return '';
    }
  });

  const [isLoading, setIsLoading] = useState(false);
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamedText, setStreamedText] = useState('');
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [history, setHistory] = useState(() => loadHistory(clientIp));
  const abortRef = useRef(null);
  const modeResultsCache = useRef(new Map());

  // Detect client device IP on mount and synchronize server-persisted history
  useEffect(() => {
    let mounted = true;

    getClientInfoApi().then(async (info) => {
      if (!mounted) return;
      const detected = info?.ip || '127.0.0.1';
      setClientIp(detected);
      try {
        localStorage.setItem('codeplus_device_ip', detected);
      } catch {}

      // Fetch server-persisted history for this specific device IP
      const serverHistory = await fetchHistoryApi(detected);
      if (mounted && Array.isArray(serverHistory) && serverHistory.length > 0) {
        setHistory(serverHistory);
        saveHistory(detected, serverHistory);
      } else if (mounted) {
        const cached = loadHistory(detected);
        if (cached.length > 0) setHistory(cached);
      }
    });

    return () => {
      mounted = false;
    };
  }, []);

  // Persist history partitioned by device IP on change
  useEffect(() => {
    if (clientIp) {
      saveHistory(clientIp, history);
    }
  }, [history, clientIp]);

  const cancelStream = useCallback(() => {
    abortRef.current?.();
    abortRef.current = null;
    setIsLoading(false);
    setIsStreaming(false);
    setStreamedText('');
  }, []);

  useEffect(() => () => abortRef.current?.(), []);

  const submitStreamingReview = useCallback((code, language, reviewMode) => {
    cancelStream();
    const { provider, model } = getSavedAiSettings();
    const key = JSON.stringify([provider, model, language, reviewMode, code]);
    setError(null);
    if (modeResultsCache.current.has(key)) {
      setResult(modeResultsCache.current.get(key));
      return;
    }
    setResult(null);
    setIsLoading(true);
    setIsStreaming(true);
    let current = true;
    const abort = streamReview(code, language, reviewMode, {
      onToken(token) {
        if (current) setStreamedText(prev => prev + token);
      },
      onDone(data) {
        if (!current) return;
        setResult(data);
        const cache = modeResultsCache.current;
        if (cache.size >= MAX_HISTORY) cache.delete(cache.keys().next().value);
        cache.set(key, data);
        setIsLoading(false);
        setIsStreaming(false);
        const entry = {
          id: Date.now(), code, fullCode: code, language, reviewMode, result: data,
          summary: data?.summary || '',
          score: data?.metrics?.healthScore ?? data?.qualityScore?.overall ?? data?.documentationScore?.overall ?? null,
          issuesCount: (data?.issues?.length || 0) + (data?.vulnerabilities?.length || 0),
          timestamp: new Date().toISOString(),
          deviceIp: clientIp || '127.0.0.1',
        };
        setHistory(prev => [entry, ...prev].slice(0, MAX_HISTORY));
        saveHistoryItemApi(entry, clientIp);
      },
      onError(err) {
        if (!current) return;
        setError(err.message);
        setIsLoading(false);
        setIsStreaming(false);
      },
    });
    abortRef.current = () => {
      current = false;
      abort();
    };
  }, [cancelStream, clientIp]);

  /**
   * Clear current review results.
   */
  const clearResult = useCallback(() => {
    setResult(null);
    setError(null);
    setStreamedText('');
  }, []);

  /**
   * Clear all history isolated for this device IP only.
   */
  const clearHistory = useCallback(() => {
    modeResultsCache.current.clear();
    setHistory([]);
    try {
      localStorage.removeItem(getStorageKey(clientIp));
      localStorage.removeItem(BASE_HISTORY_KEY);
    } catch {}
    clearHistoryApi(clientIp);
  }, [clientIp]);

  /**
   * Delete a single history item by id from this device IP's history.
   */
  const deleteHistoryItem = useCallback((id) => {
    setHistory((prev) => prev.filter((item) => item.id !== id));
    deleteHistoryItemApi(id, clientIp);
  }, [clientIp]);

  /**
   * Restore a review result directly.
   */
  const restoreReview = useCallback((reviewData) => {
    if (reviewData) {
      setResult(reviewData);
      setError(null);
      setStreamedText('');
    }
  }, []);

  return {
    isLoading,
    isStreaming,
    streamedText,
    result,
    setResult,
    error,
    history,
    clientIp,
    submitStreamingReview,
    resetCache: () => modeResultsCache.current.clear(),
    cancelStream,
    clearResult,
    clearHistory,
    deleteHistoryItem,
    restoreReview,
  };
}
