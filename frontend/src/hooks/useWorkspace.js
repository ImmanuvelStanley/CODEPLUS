import { useCallback, useEffect, useRef, useState } from 'react';
import { compareReviewsApi, fetchSharedReviewApi, getSavedAiSettings } from '../api/client';
import { getLanguageById } from '../utils/languages';
import { autoDetectLanguage } from '../utils/languageDetector';
import { useCodeReview } from './useCodeReview';

const initial = {
  language: 'python', code: getLanguageById('python').sampleCode,
  reviewMode: 'general', file: '', repo: null, sample: true,
};

export function useWorkspace() {
  const review = useCodeReview();
  const [source, setSource] = useState(initial);
  const [previous, setPrevious] = useState(null);
  const [settings, setSettings] = useState(getSavedAiSettings);
  const [models, setModels] = useState([]);
  const [comparison, setComparison] = useState(null);
  const [comparing, setComparing] = useState(false);
  const [failure, setFailure] = useState('');
  const [notice, notify] = useState('');
  const request = useRef(null);
  const { code, language, reviewMode } = source;
  const { restoreReview, cancelStream, clearResult } = review;
  const busy = comparing || review.isLoading;

  useEffect(() => {
    if (!notice) return;
    const timeout = setTimeout(() => notify(''), 3200);
    return () => clearTimeout(timeout);
  }, [notice]);

  useEffect(() => {
    if (source !== initial) return;
    const id = new URLSearchParams(window.location.search).get('review');
    if (!id) return;
    let current = true;
    fetchSharedReviewApi(id).then(data => {
      if (!current || !data) return;
      setSource(src => src === initial ? {
        ...initial, language: data.language || 'python', reviewMode: data.reviewMode || 'general',
        code: data.code || '', sample: false,
      } : src);
      restoreReview(data.result);
      notify('Shared review opened');
    }).catch(() => { if (current) notify('This review link is unavailable.'); });
    return () => { current = false; };
  }, [restoreReview, source]);

  const cancel = useCallback(() => {
    cancelStream();
    request.current?.abort();
    setComparing(false);
  }, [cancelStream]);

  const reset = useCallback(() => {
    cancel();
    clearResult();
    setComparison(null);
    setFailure('');
  }, [cancel, clearResult]);

  function replace(next, result) {
    reset();
    setPrevious(source);
    setSource(next);
    if (result) restoreReview(result);
  }

  function edit(text) {
    if (text === code) return;
    reset();
    if (!text) setPrevious(source);
    const detected = text.length > code.length + 8 ? autoDetectLanguage(text) : null;
    setSource({ ...source, code: text, language: detected?.id || language, sample: false });
    if (detected?.id && detected.id !== language) notify('Detected ' + getLanguageById(detected.id).label);
  }

  function changeLanguage(id) {
    if (id === language) return;
    reset();
    setSource({ ...source, language: id, code: source.sample ? getLanguageById(id).sampleCode : code });
  }

  function loadFile(text, file = '', repo = null) {
    const isDoc = /\.(md|txt|mdx)$|^readme$/i.test(file);
    const detected = autoDetectLanguage(text, file);
    replace({ code: text, file, repo, language: detected?.id || language,
      reviewMode: isDoc ? 'documentation' : reviewMode, sample: false });
  }

  function submit() {
    if (busy || !code.trim()) return;
    reset();
    review.submitStreamingReview(code, language, reviewMode);
  }

  async function compare(chosen) {
    if (busy || !code.trim()) return;
    reset();
    setModels(chosen);
    setComparing(true);
    const controller = new AbortController();
    request.current = controller;
    try {
      const data = await compareReviewsApi({ code, language, reviewMode, models: chosen, signal: controller.signal });
      if (controller.signal.aborted) return;
      const first = Object.values(data?.models || {}).find(item => item?.result);
      if (!first) throw new Error('No model returned a review. Check your provider settings.');
      setComparison(data);
      restoreReview(first.result);
    } catch (err) {
      if (!controller.signal.aborted) setFailure(err.message);
    } finally {
      if (!controller.signal.aborted) setComparing(false);
    }
  }

  return {
    source, review, settings, models, comparison, comparing, busy, notice, notify,
    edit, loadFile, changeLanguage, submit, compare, cancel, reset,
    error: failure || review.error,
    canRestore: Boolean(previous),
    restore() { if (previous) replace(previous); },
    changeMode(mode) { reset(); setSource({ ...source, reviewMode: mode }); },
    apply(text) { if (text) replace({ ...source, code: text, sample: false }); },
    loadExample(example) { replace({ ...initial, ...example, sample: false }); },
    loadHistory(item) {
      replace({ ...initial, language: item.language, code: item.fullCode || item.code || '',
        reviewMode: item.reviewMode || 'general', sample: false }, item.result);
    },
    saveSettings(value) { reset(); review.resetCache(); setSettings(value); notify('Model settings saved'); },
  };
}
