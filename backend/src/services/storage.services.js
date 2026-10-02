const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const DATA_DIR = path.resolve(__dirname, '../../data');
const REVIEWS_FILE = path.join(DATA_DIR, 'shared_reviews.json');

// In-memory cache for ultra-fast permalink lookups
const memoryCache = new Map();
const MAX_CACHE_SIZE = 1000;

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(REVIEWS_FILE)) {
    fs.writeFileSync(REVIEWS_FILE, JSON.stringify({}, null, 2), 'utf8');
  }
}

function loadAllReviews() {
  try {
    ensureDataDir();
    const raw = fs.readFileSync(REVIEWS_FILE, 'utf8');
    return JSON.parse(raw || '{}');
  } catch (err) {
    console.warn('[Storage] Error loading shared reviews:', err.message);
    return {};
  }
}

function saveAllReviews(reviews) {
  try {
    ensureDataDir();
    fs.writeFileSync(REVIEWS_FILE, JSON.stringify(reviews, null, 2), 'utf8');
  } catch (err) {
    console.error('[Storage] Error saving shared reviews:', err.message);
  }
}

/**
 * Persists a code review and generates a unique shareable permalink ID
 */
async function saveSharedReview({ code, language, reviewMode, result, title }) {
  if (!code && !result) {
    throw new Error('Cannot share an empty review.');
  }

  // Generate clean 10-char alphanumeric share ID
  const id = 'cp_' + crypto.randomBytes(5).toString('hex');
  const timestamp = new Date().toISOString();

  const record = {
    id,
    title: title || `${language ? language.toUpperCase() : 'CODE'} Review (${reviewMode || 'General'})`,
    createdAt: timestamp,
    language: language || 'javascript',
    reviewMode: reviewMode || 'general',
    code: code || '',
    result: result || null,
  };

  // 1. Update in-memory cache
  memoryCache.set(id, record);
  if (memoryCache.size > MAX_CACHE_SIZE) {
    const firstKey = memoryCache.keys().next().value;
    memoryCache.delete(firstKey);
  }

  // 2. Persist to disk
  const all = loadAllReviews();
  all[id] = record;
  saveAllReviews(all);

  return record;
}

/**
 * Retrieves a persisted review by its permalink ID
 */
async function getSharedReview(id) {
  if (!id) return null;

  // Check in-memory cache first
  if (memoryCache.has(id)) {
    return memoryCache.get(id);
  }

  // Fallback to disk storage
  const all = loadAllReviews();
  const found = all[id] || null;

  if (found) {
    memoryCache.set(id, found);
  }

  return found;
}

module.exports = {
  saveSharedReview,
  getSharedReview,
};
