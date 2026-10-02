const rateLimit = require('express-rate-limit');
const config = require('../config');
const { getClientIp } = require('../services/history.services');

const apiLimiter = rateLimit({
  windowMs: config.rateLimit.windowMs,
  max: config.rateLimit.max,
  keyGenerator: (req) => getClientIp(req),
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: 'Too many requests. Please wait a moment before trying again.',
  },
});

module.exports = { apiLimiter };
