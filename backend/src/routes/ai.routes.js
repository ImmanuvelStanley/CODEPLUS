const express = require('express');
const router = express.Router();
const aiController = require('../controllers/ai.controller');
const { validateReviewRequest } = require('../middleware/validator');
const { apiLimiter } = require('../middleware/rateLimiter');

// Standard review endpoint
router.post('/get-review', apiLimiter, validateReviewRequest, aiController.getReview);

// Streaming review endpoint (SSE)
router.post('/stream-review', apiLimiter, validateReviewRequest, aiController.streamReview);

// GitHub file import endpoint (server-side proxy)
router.post('/github-import', apiLimiter, aiController.importGitHubFile);

// GitHub raw image asset proxy endpoint
router.get('/github-proxy-asset', aiController.proxyImageAsset);

// Live Code Execution & Verification Compiler endpoint
router.post('/execute-code', apiLimiter, aiController.runCodeExecution);

// Interactive Claude-grade AI Code Assistant endpoint
router.post('/ask-assistant', apiLimiter, aiController.askAssistantHandler);

module.exports = router;
