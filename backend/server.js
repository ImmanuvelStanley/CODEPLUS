const app = require('./src/app');
const config = require('./src/config');

const port = Number(config.port) || 3000;
const host = process.env.HOST || '0.0.0.0';
const frontendUrl = String(config.frontendUrl || 'http://localhost:5173');

const server = app.listen(port, host, () => {
  console.log(`
  ╔═══════════════════════════════════════════════╗
  ║   🚀  AI Code Reviewer — Backend v2.0.0      ║
  ║   📡  Server running on port ${String(port).padEnd(15)}  ║
  ║   🌐  CORS origin: ${frontendUrl.padEnd(24)}║
  ║   🔑  Groq API Key: ${config.groqApiKey ? 'Configured ✅' : 'MISSING ❌   '}       ║
  ╚═══════════════════════════════════════════════╝
  `);
});

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`[Server Error] Port ${port} is already in use.`);
  } else {
    console.error('[Server Error]', err.message);
  }
});

module.exports = server;
