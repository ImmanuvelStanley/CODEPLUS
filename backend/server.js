const app = require('./src/app');
const config = require('./src/config');

app.listen(config.port, '0.0.0.0', () => {
  console.log(`
  ╔═══════════════════════════════════════════════╗
  ║   🚀  AI Code Reviewer — Backend v2.0.0      ║
  ║   📡  Server running on port ${String(config.port).padEnd(15)}  ║
  ║   🌐  CORS origin: ${config.frontendUrl.padEnd(24)}║
  ║   🔑  Groq API Key: ${config.groqApiKey ? 'Configured ✅' : 'MISSING ❌   '}       ║
  ╚═══════════════════════════════════════════════╝
  `);
});
