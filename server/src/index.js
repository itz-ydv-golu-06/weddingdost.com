/* Entry point: starts the API and static site server. */
import http from 'node:http';
import { config } from './config.js';
import { handle } from './app.js';
import { getDb, closeDb } from './db.js';

getDb();

const server = http.createServer((req, res) => {
  handle(req, res).catch((err) => {
    console.error('[api] unhandled', err);
    if (!res.headersSent) {
      res.writeHead(500, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: { code: 'INTERNAL', message: 'Something went wrong. Try again.' } }));
    } else {
      res.end();
    }
  });
});

server.listen(config.port, config.host, () => {
  console.log(`[server] WeddingDost on http://${config.host}:${config.port}`);
  console.log(
    `[server] AI: ${config.arkApiKey ? 'BytePlus ' + config.arkModel : 'not set (fixed replies)'} | ` +
      `SMS: ${config.msg91AuthKey ? 'MSG91' : 'dev outbox (no SMS)'} | DB: ${config.databasePath}`
  );
});

function shutdown() {
  server.close(() => {
    closeDb();
    process.exit(0);
  });
  setTimeout(() => process.exit(0), 2000).unref();
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
