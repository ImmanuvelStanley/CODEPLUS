const aiService = require('../services/ai.services');
const { fetchGitHubFileServer, proxyGitHubImage } = require('../services/github.services');
const { executeCode } = require('../services/compiler.services');
const historyService = require('../services/history.services');

function extractAiOptions(req) {
  const provider = req.headers['x-ai-provider'] || req.validatedBody?.provider || req.body?.provider || 'groq';
  const model = req.headers['x-ai-model'] || req.validatedBody?.model || req.body?.model || '';
  const apiKey = req.headers['x-custom-api-key'] || req.validatedBody?.apiKey || req.body?.apiKey || '';
  const clientIp = historyService.getClientIp(req);
  return { provider, model, apiKey, clientIp };
}

/**
 * POST /ai/get-review
 * Standard (non-streaming) code review endpoint supporting multi-model AI routing.
 */
async function getReview(req, res, next) {
  try {
    const { code, language, reviewMode } = req.validatedBody;
    const options = extractAiOptions(req);
    const result = await aiService.getCodeReview(code, language, reviewMode, options);
    res.json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
}

/**
 * POST /ai/stream-review
 * Streaming (SSE) code review endpoint supporting multi-model AI routing.
 */
async function streamReview(req, res, next) {
  try {
    const { code, language, reviewMode } = req.validatedBody;
    const options = extractAiOptions(req);
    await aiService.streamCodeReview(code, language, reviewMode, res, options);
  } catch (error) {
    if (res.headersSent) {
      res.write(`data: ${JSON.stringify({ error: error.message, done: true })}\n\n`);
      res.end();
    } else {
      next(error);
    }
  }
}

/**
 * POST /ai/github-import
 * Proxies fetching public GitHub files server-side to prevent browser CORS failures.
 */
async function importGitHubFile(req, res, next) {
  try {
    const { url } = req.body;
    const result = await fetchGitHubFileServer(url);
    res.json({ success: true, data: result, code: typeof result === 'string' ? result : result.code });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /ai/github-proxy-asset?url=...
 * Proxies raw GitHub image buffers to ensure cross-origin clean image rendering in browsers.
 */
async function proxyImageAsset(req, res, next) {
  try {
    const assetUrl = req.query.url;
    await proxyGitHubImage(assetUrl, res);
  } catch (error) {
    next(error);
  }
}

/**
 * POST /ai/execute-code
 * Compiles and runs code to verify AI refactored code accuracy.
 */
async function runCodeExecution(req, res, next) {
  try {
    const { code, language, originalCode, issues } = req.body;
    const result = await executeCode(code, language, originalCode, issues);
    res.json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
}

/**
 * POST /ai/ask-assistant
 * Interactive AI code assistant for technical follow-ups, bug explanations, and queries.
 */
async function askAssistantHandler(req, res, next) {
  try {
    const { code, language, question, context, level } = req.body;
    if (!question || !question.trim()) {
      return res.status(400).json({ success: false, error: 'Question is required.' });
    }
    const options = extractAiOptions(req);
    const result = await aiService.askCodeAssistant(code || '', language || 'javascript', question, context || {}, level || 'auto', options);
    res.json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
}

/**
 * POST /ai/ask-assistant/stream
 * Ultra-fast streaming (SSE) interactive AI assistant endpoint.
 */
async function streamAssistantHandler(req, res, next) {
  try {
    const { code, language, question, context, level } = req.body;
    if (!question || !question.trim()) {
      return res.status(400).json({ success: false, error: 'Question is required.' });
    }
    const options = extractAiOptions(req);
    await aiService.streamCodeAssistant(code || '', language || 'javascript', question, context || {}, level || 'auto', res, options);
  } catch (error) {
    if (res.headersSent) {
      res.write(`data: ${JSON.stringify({ error: error.message, done: true })}\n\n`);
      res.end();
    } else {
      next(error);
    }
  }
}


const storageService = require('../services/storage.services');

/**
 * POST /ai/share
 * Creates a persistent shareable review permalink.
 */
async function createShareableReview(req, res, next) {
  try {
    const { code, language, reviewMode, result, title } = req.body;
    if (!result && !code) {
      return res.status(400).json({ success: false, error: 'Review payload or code is required.' });
    }
    const record = await storageService.saveSharedReview({ code, language, reviewMode, result, title });
    res.json({ success: true, data: record });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /ai/share/:id
 * Retrieves a persistent review permalink by its ID.
 */
async function getSharedReviewById(req, res, next) {
  try {
    const { id } = req.params;
    const record = await storageService.getSharedReview(id);
    if (!record) {
      return res.status(404).json({ success: false, error: 'Shared review not found or expired.' });
    }
    res.json({ success: true, data: record });
  } catch (error) {
    next(error);
  }
}

const comparisonService = require('../services/ai/comparison.services');

/**
 * POST /ai/compare-reviews
 * Runs parallel audits across multiple AI models and generates a cross-model consensus analysis.
 */
async function compareReviews(req, res, next) {
  try {
    const { code, language, reviewMode, models, customKeys } = req.body;
    if (!code || !code.trim()) {
      return res.status(400).json({ success: false, error: 'Source code is required for comparison.' });
    }
    const resolvedLang = language || 'javascript';
    const resolvedMode = reviewMode || 'clean-code';

    const keys = customKeys || {};
    if (req.headers['x-custom-api-key']) {
      const activeProv = req.headers['x-ai-provider'] || 'claude';
      keys[activeProv] = req.headers['x-custom-api-key'];
    }

    const comparisonData = await comparisonService.compareCodeReviews(code, resolvedLang, resolvedMode, models, keys);
    res.json({ success: true, data: comparisonData });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /ai/history
 * Retrieves isolated review history for the requesting device IP.
 */
async function getDeviceHistory(req, res, next) {
  try {
    const clientIp = historyService.getClientIp(req);
    const history = await historyService.getHistoryByIp(clientIp);
    res.json({ success: true, clientIp, data: history });
  } catch (error) {
    next(error);
  }
}

/**
 * POST /ai/history
 * Saves a review item specifically to the requesting device IP's isolated history.
 */
async function saveDeviceHistoryItem(req, res, next) {
  try {
    const clientIp = historyService.getClientIp(req);
    const item = req.body;
    if (!item) {
      return res.status(400).json({ success: false, error: 'Review item payload is required.' });
    }
    const saved = await historyService.saveHistoryItem(clientIp, item);
    res.json({ success: true, clientIp, data: saved });
  } catch (error) {
    next(error);
  }
}

/**
 * DELETE /ai/history/:id
 * Deletes a single review item from the requesting device IP's isolated history.
 */
async function deleteDeviceHistoryItem(req, res, next) {
  try {
    const clientIp = historyService.getClientIp(req);
    const { id } = req.params;
    await historyService.deleteHistoryItem(clientIp, id);
    res.json({ success: true, clientIp, deletedId: id });
  } catch (error) {
    next(error);
  }
}

/**
 * DELETE /ai/history
 * Clears all history belonging to the requesting device IP only.
 */
async function clearDeviceHistory(req, res, next) {
  try {
    const clientIp = historyService.getClientIp(req);
    await historyService.clearHistoryByIp(clientIp);
    res.json({ success: true, clientIp, cleared: true });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /ai/client-info
 * Returns the detected client device IP address and isolation status.
 */
async function getClientInfo(req, res, next) {
  try {
    const clientIp = historyService.getClientIp(req);
    res.json({
      success: true,
      ip: clientIp,
      userAgent: req.headers['user-agent'] || '',
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getReview,
  streamReview,
  importGitHubFile,
  proxyImageAsset,
  runCodeExecution,
  askAssistantHandler,
  streamAssistantHandler,
  createShareableReview,
  getSharedReviewById,
  compareReviews,
  getDeviceHistory,
  saveDeviceHistoryItem,
  deleteDeviceHistoryItem,
  clearDeviceHistory,
  getClientInfo,
};

