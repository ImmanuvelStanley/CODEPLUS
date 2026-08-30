const express = require('express');
const cors = require('cors');
const config = require('./config');
const aiRoutes = require('./routes/ai.routes');
const { errorHandler } = require('./middleware/errorHandler');
const { SUPPORTED_LANGUAGES, REVIEW_MODES } = require('./middleware/validator');

const app = express();

// ── Middleware ──────────────────────────────────────────
app.use(cors({
  origin: (origin, callback) => {
    // Allow requests from localhost, local IP addresses, or without origin (mobile)
    callback(null, true);
  },
  methods: ['GET', 'POST', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'Accept'],
  credentials: true,
}));
app.use(express.json({ limit: config.payloadLimit }));

// ── Health Check ───────────────────────────────────────
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    version: '2.0.0',
    groqConfigured: !!config.groqApiKey,
  });
});

// ── Meta endpoint (languages & modes) ─────────────────
app.get('/api/meta', (req, res) => {
  res.json({
    success: true,
    data: {
      languages: SUPPORTED_LANGUAGES,
      reviewModes: REVIEW_MODES,
    },
  });
});

// ── API Routes ─────────────────────────────────────────
app.use('/ai', aiRoutes);

// ── Global Error Handler ───────────────────────────────
app.use(errorHandler);

module.exports = app;
