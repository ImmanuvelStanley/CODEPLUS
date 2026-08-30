import { useState, useCallback, useRef, useEffect } from 'react';
import { fetchReview, streamReview } from '../api/client';

const HISTORY_KEY = 'ai_code_reviewer_history';
const MAX_HISTORY = 20;

/**
 * Load review history from localStorage.
 */
function loadHistory() {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

/**
 * Save review history to localStorage.
 */
function saveHistory(history) {
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(history.slice(0, MAX_HISTORY)));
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
 * - Review history (localStorage)
 */
export function useCodeReview() {
  const [isLoading, setIsLoading] = useState(false);
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamedText, setStreamedText] = useState('');
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [history, setHistory] = useState(loadHistory);
  const abortRef = useRef(null);
  const modeResultsCache = useRef(new Map());

  // Helper to construct cache key
  const getModeCacheKey = (code, language, mode) => {
    return `${(language || 'code').toLowerCase()}:${(mode || 'general').toLowerCase()}:${(code || '').trim()}`;
  };

  // Persist history on change
  useEffect(() => {
    saveHistory(history);
  }, [history]);

  /**
   * Staggered gentle background cache to avoid rate limit spikes.
   */
  const prefetchOtherModes = useCallback((code, language, currentMode) => {
    if (!code || !code.trim()) return;
    const allModes = ['general', 'security', 'performance', 'clean-code', 'test-generation'];
    const otherModes = allModes.filter((m) => m !== currentMode);

    // Stagger calls by 1.2s to prevent 429 rate-limit contention on AI providers
    otherModes.forEach((mode, idx) => {
      const key = getModeCacheKey(code, language, mode);
      if (!modeResultsCache.current.has(key)) {
        setTimeout(() => {
          if (!modeResultsCache.current.has(key)) {
            fetchReview(code, language, mode)
              .then((data) => {
                if (data) modeResultsCache.current.set(key, data);
              })
              .catch(() => {});
          }
        }, (idx + 1) * 1200);
      }
    });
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

      // Add to history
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
      };
      setHistory((prev) => [entry, ...prev].slice(0, MAX_HISTORY));
    } catch (err) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  }, [prefetchOtherModes]);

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
        };
        setHistory((prev) => [entry, ...prev].slice(0, MAX_HISTORY));
      },
      onError: (err) => {
        setError(err.message);
        setIsLoading(false);
        setIsStreaming(false);
      },
    });

    abortRef.current = abort;
  }, [prefetchOtherModes]);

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
   * Clear all history.
   */
  const clearHistory = useCallback(() => {
    setHistory([]);
    localStorage.removeItem(HISTORY_KEY);
  }, []);

  /**
   * Delete a single history item by id.
   */
  const deleteHistoryItem = useCallback((id) => {
    setHistory((prev) => prev.filter((item) => item.id !== id));
  }, []);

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
