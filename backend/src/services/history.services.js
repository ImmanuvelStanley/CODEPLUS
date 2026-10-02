const fs = require('fs');
const path = require('path');

const DATA_DIR = path.resolve(__dirname, '../../data');
const HISTORIES_FILE = path.join(DATA_DIR, 'user_histories.json');
const MAX_HISTORY_PER_IP = 50;

// In-memory cache for ultra-low latency lookups
const historyMemoryCache = new Map();
let isInitialized = false;

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(HISTORIES_FILE)) {
    fs.writeFileSync(HISTORIES_FILE, JSON.stringify({}, null, 2), 'utf8');
  }
}

function loadAllHistories() {
  try {
    ensureDataDir();
    const raw = fs.readFileSync(HISTORIES_FILE, 'utf8');
    return JSON.parse(raw || '{}');
  } catch (err) {
    console.warn('[HistoryService] Error loading user histories:', err.message);
    return {};
  }
}

function saveAllHistories(data) {
  try {
    ensureDataDir();
    fs.writeFileSync(HISTORIES_FILE, JSON.stringify(data, null, 2), 'utf8');
  } catch (err) {
    console.error('[HistoryService] Error saving user histories:', err.message);
  }
}

function initCache() {
  if (isInitialized) return;
  const diskData = loadAllHistories();
  for (const [ip, items] of Object.entries(diskData)) {
    if (Array.isArray(items)) {
      historyMemoryCache.set(ip, items);
    }
  }
  isInitialized = true;
}

/**
 * Normalizes any raw IP address:
 * - Trims whitespace
 * - Strips IPv4-mapped IPv6 prefix '::ffff:'
 * - Converts IPv6 loopback '::1' to '127.0.0.1'
 * - Extracts first IP if comma-separated (e.g. from proxy chains)
 */
function normalizeIp(rawIp) {
  if (!rawIp || typeof rawIp !== 'string') return '127.0.0.1';
  let ip = rawIp.trim();

  // If comma separated proxy list (e.g. "client, proxy1, proxy2"), take the first client IP
  if (ip.includes(',')) {
    ip = ip.split(',')[0].trim();
  }

  // IPv6 mapped IPv4 address
  if (ip.startsWith('::ffff:')) {
    ip = ip.replace('::ffff:', '');
  }

  // IPv6 loopback
  if (ip === '::1' || ip === 'localhost') {
    return '127.0.0.1';
  }

  return ip || '127.0.0.1';
}

/**
 * Extracts and normalizes the client device IP from request headers or socket.
 * Handles reverse proxies, Vite dev proxy, Cloudflare, AWS, and local LAN IPs.
 */
function getClientIp(req) {
  if (!req) return '127.0.0.1';

  // 1. Client explicitly provided header (if frontend detected it)
  const clientHeader = req.headers?.['x-client-ip'];
  if (clientHeader) return normalizeIp(clientHeader);

  // 2. Standard proxy forwarded header
  const xForwardedFor = req.headers?.['x-forwarded-for'];
  if (xForwardedFor) return normalizeIp(xForwardedFor);

  // 3. Real IP header (Nginx / Cloudflare)
  const xRealIp = req.headers?.['x-real-ip'] || req.headers?.['cf-connecting-ip'];
  if (xRealIp) return normalizeIp(xRealIp);

  // 4. Express req.ip (when trust proxy is enabled)
  if (req.ip) return normalizeIp(req.ip);

  // 5. Raw socket remote address
  if (req.socket?.remoteAddress) return normalizeIp(req.socket.remoteAddress);
  if (req.connection?.remoteAddress) return normalizeIp(req.connection.remoteAddress);

  return '127.0.0.1';
}

/**
 * Retrieves the isolated review history for a specific IP.
 */
async function getHistoryByIp(rawIp) {
  initCache();
  const ip = normalizeIp(rawIp);
  const items = historyMemoryCache.get(ip);
  if (items) {
    return [...items];
  }

  // Check disk if not in memory
  const all = loadAllHistories();
  const found = all[ip] || [];
  historyMemoryCache.set(ip, found);
  return [...found];
}

/**
 * Saves a review record into the isolated history for a specific IP.
 */
async function saveHistoryItem(rawIp, item) {
  initCache();
  const ip = normalizeIp(rawIp);
  if (!item) return null;

  const currentList = await getHistoryByIp(ip);

  const newEntry = {
    id: item.id || Date.now(),
    code: item.code || item.fullCode || '',
    fullCode: item.fullCode || item.code || '',
    language: item.language || 'javascript',
    reviewMode: item.reviewMode || 'general',
    summary: item.summary || item.result?.summary || '',
    score: item.score ?? item.result?.metrics?.healthScore ?? item.result?.qualityScore?.overall ?? null,
    issuesCount: item.issuesCount ?? ((item.result?.issues?.length || 0) + (item.result?.vulnerabilities?.length || 0)),
    result: item.result || null,
    timestamp: item.timestamp || new Date().toISOString(),
    deviceIp: ip,
  };

  // Prepend new item and enforce maximum history limit per device
  const updatedList = [newEntry, ...currentList.filter((existing) => existing.id !== newEntry.id)].slice(0, MAX_HISTORY_PER_IP);

  // Update in-memory cache
  historyMemoryCache.set(ip, updatedList);

  // Persist to disk
  const all = loadAllHistories();
  all[ip] = updatedList;
  saveAllHistories(all);

  return newEntry;
}

/**
 * Deletes a single review record by ID for a specific IP.
 */
async function deleteHistoryItem(rawIp, itemId) {
  initCache();
  const ip = normalizeIp(rawIp);
  const currentList = await getHistoryByIp(ip);

  const updatedList = currentList.filter((item) => String(item.id) !== String(itemId));

  historyMemoryCache.set(ip, updatedList);

  const all = loadAllHistories();
  all[ip] = updatedList;
  saveAllHistories(all);

  return true;
}

/**
 * Clears all review history for a specific IP without affecting other users.
 */
async function clearHistoryByIp(rawIp) {
  initCache();
  const ip = normalizeIp(rawIp);

  historyMemoryCache.set(ip, []);

  const all = loadAllHistories();
  all[ip] = [];
  saveAllHistories(all);

  return true;
}

module.exports = {
  normalizeIp,
  getClientIp,
  getHistoryByIp,
  saveHistoryItem,
  deleteHistoryItem,
  clearHistoryByIp,
};
