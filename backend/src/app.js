const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const config = require('./config');
const aiRoutes = require('./routes/ai.routes');
const { errorHandler } = require('./middleware/errorHandler');
const { SUPPORTED_LANGUAGES, REVIEW_MODES } = require('./middleware/validator');
const { SUPPORTED_PROVIDERS } = require('./services/ai/providers');

const app = express();

// Trust reverse proxy and Vite dev server headers to resolve real client IP
app.set('trust proxy', true);

// ── Middleware ──────────────────────────────────────────
app.use(cors({
  origin: (origin, callback) => {
    // Allow requests from localhost, local IP addresses, or without origin (mobile)
    callback(null, true);
  },
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'Accept', 'x-ai-provider', 'x-custom-api-key', 'x-ai-model', 'x-client-ip', 'x-device-id'],
  credentials: true,
}));
app.use(express.json({ limit: config.payloadLimit }));

// ── Health Check ───────────────────────────────────────
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    version: '3.0.0',
    groqConfigured: !!config.groqApiKey,
    providersCount: Object.keys(SUPPORTED_PROVIDERS).length,
  });
});

// ── Meta endpoint (languages, modes, & AI providers) ──
app.get('/api/meta', (req, res) => {
  res.json({
    success: true,
    data: {
      languages: SUPPORTED_LANGUAGES,
      reviewModes: REVIEW_MODES,
      providers: SUPPORTED_PROVIDERS,
    },
  });
});

// ── API Routes ─────────────────────────────────────────
app.use('/ai', aiRoutes);

// ── Serve Frontend SPA in Production ───────────────────
const frontendDist = path.resolve(__dirname, '../../frontend/dist');
if (fs.existsSync(frontendDist)) {
  app.use(express.static(frontendDist));
  app.get('*', (req, res, next) => {
    // Only route to index.html if not an API endpoint
    if (req.path.startsWith('/ai') || req.path.startsWith('/api') || req.path === '/health') {
      return next();
    }
    res.sendFile(path.join(frontendDist, 'index.html'));
  });
}

// ── Global Error Handler ───────────────────────────────
app.use(errorHandler);

module.exports = app;
