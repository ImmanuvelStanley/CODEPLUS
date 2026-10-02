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

// Interactive Claude-grade AI Code Assistant endpoints
router.post('/ask-assistant', apiLimiter, aiController.askAssistantHandler);
router.post('/ask-assistant/stream', apiLimiter, aiController.streamAssistantHandler);

// Persistent shareable review permalink endpoints
router.post('/share', apiLimiter, aiController.createShareableReview);
router.get('/share/:id', aiController.getSharedReviewById);

// Multi-Model Comparison & Consensus Audit endpoint
router.post('/compare-reviews', apiLimiter, aiController.compareReviews);

// Device IP-isolated Review History endpoints
router.get('/history', aiController.getDeviceHistory);
router.post('/history', aiController.saveDeviceHistoryItem);
router.delete('/history/:id', aiController.deleteDeviceHistoryItem);
router.delete('/history', aiController.clearDeviceHistory);

// Client device diagnostic and IP identification
router.get('/client-info', aiController.getClientInfo);

module.exports = router;
