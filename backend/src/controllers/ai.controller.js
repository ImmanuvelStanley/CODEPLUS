const aiService = require('../services/ai.services');
const { fetchGitHubFileServer, proxyGitHubImage } = require('../services/github.services');
const { executeCode } = require('../services/compiler.services');

/**
 * POST /ai/get-review
 * Standard (non-streaming) code review endpoint.
 */
async function getReview(req, res, next) {
  try {
    const { code, language, reviewMode } = req.validatedBody;
    const result = await aiService.getCodeReview(code, language, reviewMode);
    res.json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
}

/**
 * POST /ai/stream-review
 * Streaming (SSE) code review endpoint.
 */
async function streamReview(req, res, next) {
  try {
    const { code, language, reviewMode } = req.validatedBody;
    await aiService.streamCodeReview(code, language, reviewMode, res);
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
    const result = await aiService.askCodeAssistant(code || '', language || 'javascript', question, context || {}, level || 'auto');
    res.json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
}

module.exports = { getReview, streamReview, importGitHubFile, proxyImageAsset, runCodeExecution, askAssistantHandler };
