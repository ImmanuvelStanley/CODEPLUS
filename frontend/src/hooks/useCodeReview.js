import { useState, useCallback, useRef, useEffect } from 'react';
import {
  fetchReview,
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
 * - Review history strictly isolated by client device IP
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

  // Helper to construct cache key
  const getModeCacheKey = (code, language, mode) => {
    return `${(language || 'code').toLowerCase()}:${(mode || 'general').toLowerCase()}:${(code || '').trim()}`;
  };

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

  /**
   * Background prefetching disabled to prevent 429 rate-limit contention on AI providers.
   */
  const prefetchOtherModes = useCallback((_code, _language, _currentMode) => {
    // Intentionally no-op to preserve 100% token bandwidth for the primary review request
  }, []);

  /**
   * Submit code for review (non-streaming).
   */
  const submitReview = useCallback(async (code, language, reviewMode) => {
    const cacheKey = getModeCacheKey(code, language, reviewMode);
    
    // Check if result is already in memory
    if (modeResultsCache.current.has(cacheKey)) {
      setResult(modeResultsCache.current.get(cacheKey));
      setError(null);
      setIsLoading(false);
      setIsStreaming(false);
      setStreamedText('');
      return;
    }

    setIsLoading(true);
    setError(null);
    setResult(null);
    setStreamedText('');

    try {
      const data = await fetchReview(code, language, reviewMode);
      setResult(data);
      modeResultsCache.current.set(cacheKey, data);
      prefetchOtherModes(code, language, reviewMode);

      // Add to device IP-isolated history
      const entry = {
        id: Date.now(),
        code: code,
        fullCode: code,
        language,
        reviewMode,
        summary: data?.summary || '',
        score: data?.metrics?.healthScore || data?.qualityScore?.overall || data?.documentationScore?.overall || null,
        issuesCount: (data?.issues?.length || 0) + (data?.vulnerabilities?.length || 0),
        result: data,
        timestamp: new Date().toISOString(),
        deviceIp: clientIp || '127.0.0.1',
      };
      setHistory((prev) => [entry, ...prev].slice(0, MAX_HISTORY));
      saveHistoryItemApi(entry, clientIp);
    } catch (err) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  }, [prefetchOtherModes, clientIp]);

  /**
   * Submit code for streaming review (SSE).
   */
  const submitStreamingReview = useCallback((code, language, reviewMode) => {
    const cacheKey = getModeCacheKey(code, language, reviewMode);

    // If already cached in memory, switch immediately
    if (modeResultsCache.current.has(cacheKey)) {
      if (abortRef.current) {
        abortRef.current();
        abortRef.current = null;
      }
      setResult(modeResultsCache.current.get(cacheKey));
      setError(null);
      setIsLoading(false);
      setIsStreaming(false);
      setStreamedText('');
      return;
    }

    // Cancel any in-flight stream
    if (abortRef.current) abortRef.current();

    setIsLoading(true);
    setIsStreaming(true);
    setError(null);
    setResult(null);
    setStreamedText('');

    const abort = streamReview(code, language, reviewMode, {
      onToken: (token) => {
        setStreamedText((prev) => prev + token);
      },
      onDone: (data) => {
        setResult(data);
        modeResultsCache.current.set(cacheKey, data);
        setIsLoading(false);
        setIsStreaming(false);
        prefetchOtherModes(code, language, reviewMode);

        const entry = {
          id: Date.now(),
          code: code,
          fullCode: code,
          language,
          reviewMode,
          summary: data?.summary || '',
          score: data?.metrics?.healthScore || data?.qualityScore?.overall || data?.documentationScore?.overall || null,
          issuesCount: (data?.issues?.length || 0) + (data?.vulnerabilities?.length || 0),
          result: data,
          timestamp: new Date().toISOString(),
          deviceIp: clientIp || '127.0.0.1',
        };
        setHistory((prev) => [entry, ...prev].slice(0, MAX_HISTORY));
        saveHistoryItemApi(entry, clientIp);
      },
      onError: (err) => {
        setError(err.message);
        setIsLoading(false);
        setIsStreaming(false);
      },
    });

    abortRef.current = abort;
  }, [prefetchOtherModes, clientIp]);

  /**
   * Switch mode dynamically: displays cached review instantly if available,
   * or triggers automated review for the new mode.
   */
  const switchReviewMode = useCallback((newMode, code, language, useStreaming = true) => {
    if (!code || !code.trim()) return;

    const cacheKey = getModeCacheKey(code, language, newMode);
    if (modeResultsCache.current.has(cacheKey)) {
      if (abortRef.current) {
        abortRef.current();
        abortRef.current = null;
      }
      setResult(modeResultsCache.current.get(cacheKey));
      setError(null);
      setIsLoading(false);
      setIsStreaming(false);
      setStreamedText('');
    } else {
      if (useStreaming) {
        submitStreamingReview(code, language, newMode);
      } else {
        submitReview(code, language, newMode);
      }
    }
  }, [submitStreamingReview, submitReview]);

  /**
   * Cancel any in-progress streaming request.
   */
  const cancelStream = useCallback(() => {
    if (abortRef.current) {
      abortRef.current();
      abortRef.current = null;
    }
    setIsLoading(false);
    setIsStreaming(false);
  }, []);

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
    submitReview,
    submitStreamingReview,
    switchReviewMode,
    cancelStream,
    clearResult,
    clearHistory,
    deleteHistoryItem,
    restoreReview,
  };
}
