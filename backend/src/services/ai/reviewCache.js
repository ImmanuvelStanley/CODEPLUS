const crypto = require('node:crypto');

const CACHE_MAX = 100;
const CACHE_TTL_MS = 15 * 60 * 1000; // 15 minutes
const reviewCache = new Map();

function getCacheKey(code, language, reviewMode, clientIp = 'default') {
  return crypto.createHash('sha256').update(`${clientIp}:${language}:${reviewMode}:${code}`).digest('hex');
}

function getCachedReview(code, language, reviewMode, clientIp = 'default') {
  const key = getCacheKey(code, language, reviewMode, clientIp);
  const entry = reviewCache.get(key);
  if (entry && Date.now() - entry.timestamp < CACHE_TTL_MS) {
    return entry.result;
  }
  if (entry) reviewCache.delete(key);
  return null;
}

function setCachedReview(code, language, reviewMode, result, clientIp = 'default') {
  const key = getCacheKey(code, language, reviewMode, clientIp);
  if (reviewCache.size >= CACHE_MAX) {
    const firstKey = reviewCache.keys().next().value;
    reviewCache.delete(firstKey);
  }
  reviewCache.set(key, { result, timestamp: Date.now() });
}

module.exports = { getCachedReview, setCachedReview };
