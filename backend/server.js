const app = require('./src/app');
const config = require('./src/config');

const port = Number(config.port) || 3000;
const host = process.env.HOST || '0.0.0.0';

const server = app.listen(port, host, () => {
  console.log(`CodePlus API listening on ${host}:${port}`);
  console.log(`Groq configuration: ${config.groqApiKey ? 'available' : 'no server key'}`);
});

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`[Server Error] Port ${port} is already in use.`);
  } else {
    console.error('[Server Error]', err.message);
  }
});

module.exports = server;
