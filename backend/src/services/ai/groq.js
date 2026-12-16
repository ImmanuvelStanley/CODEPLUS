const Groq = require('groq-sdk');
const config = require('../../config');
const groq = new Groq({ apiKey: config.groqApiKey });

const DEFAULT_GROQ_MODELS = [
  'openai/gpt-oss-120b',
  'qwen/qwen3.8-27b',
  'openai/gpt-oss-20b',
  'llama-3.3-70b-versatile',
  'deepseek-r1-distill-llama-70b',
];

let cachedAvailableModels = null;
let lastModelDiscoveryTime = 0;
const MODEL_CACHE_TTL = 15 * 60 * 1000; // 15 minutes

/**
 * Dynamically queries Groq for currently active chat completion models.
 * Automatically adapts when models are updated or retired on Groq.
 */
async function getAvailableGroqModels() {
  const now = Date.now();
  if (cachedAvailableModels && cachedAvailableModels.length > 0 && (now - lastModelDiscoveryTime < MODEL_CACHE_TTL)) {
    return cachedAvailableModels;
  }

  if (!config.groqApiKey) {
    return DEFAULT_GROQ_MODELS;
  }

  try {
    const listRes = await groq.models.list();
    if (listRes?.data && Array.isArray(listRes.data)) {
      const activeIds = new Set(listRes.data.map((m) => m.id));
      const validActive = listRes.data
        .map((m) => m.id)
        .filter((id) => !id.includes('whisper') && !id.includes('prompt-guard') && !id.includes('guard') && !id.includes('orpheus') && !id.includes('safeguard') && !id.includes('allam') && !id.includes('vision'));

      const sorted = [];
      for (const pref of DEFAULT_GROQ_MODELS) {
        if (activeIds.has(pref)) {
          sorted.push(pref);
        }
      }
      for (const act of validActive) {
        if (!sorted.includes(act)) {
          sorted.push(act);
        }
      }

      if (sorted.length > 0) {
        cachedAvailableModels = sorted;
        lastModelDiscoveryTime = now;
        return sorted;
      }
    }
  } catch (err) {
    console.warn('[Groq Model Discovery] Query failed, using default catalog:', err.message);
  }

  return DEFAULT_GROQ_MODELS;
}

/**
 * Execute Groq AI completion with dynamic multi-model availability and rate-limit cascade.
 */
async function callGroqWithFallback(executor, preferredModel = '') {
  let models = await getAvailableGroqModels();
  if (preferredModel && models.includes(preferredModel)) {
    models = [preferredModel, ...models.filter((m) => m !== preferredModel)];
  }
  let lastError = null;

  for (let i = 0; i < models.length; i++) {
    const modelName = models[i];
    try {
      return await executor(modelName);
    } catch (err) {
      lastError = err;
      const status = err?.status || err?.statusCode || 500;
      const isRateLimit = status === 429 || err?.message?.toLowerCase().includes('rate_limit') || err?.message?.includes('429');
      const isNotFound = status === 404 || err?.message?.toLowerCase().includes('does not exist') || err?.message?.toLowerCase().includes('model_not_found') || err?.message?.includes('decommissioned');

      if (i < models.length - 1) {
        const nextModel = models[i + 1];
        if (isRateLimit) {
          console.warn(`[Groq AI Fallback] Rate limit hit on '${modelName}'. Auto-switching to '${nextModel}'...`);
          await new Promise((resolve) => setTimeout(resolve, 200));
        } else if (isNotFound) {
          console.warn(`[Groq AI Fallback] Model '${modelName}' unavailable. Switching to '${nextModel}'...`);
        } else {
          console.warn(`[Groq AI Fallback] Error on model '${modelName}': ${err.message}. Switching to '${nextModel}'...`);
          await new Promise((resolve) => setTimeout(resolve, 300));
        }
        continue;
      }
      throw err;
    }
  }

  throw lastError;
}

module.exports = { groq, callGroqWithFallback };
