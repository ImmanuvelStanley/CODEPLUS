const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const config = {
  port: parseInt(process.env.PORT, 10) || 3000,
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:5173',
  groqApiKey: process.env.GROQ_API_KEY || '',
  nodeEnv: process.env.NODE_ENV || 'development',
  rateLimit: {
    windowMs: 60 * 1000, // 1 minute
    max: 15,             // 15 requests per minute per IP
  },
  payloadLimit: '50kb',
};

module.exports = config;
