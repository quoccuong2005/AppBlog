const { createServer } = require('node:http');
const { createApp } = require('./app');
const { attachSocketServer } = require('./socket');

const port = Number(process.env.MOCK_PORT || 4000);
const app = createApp();
const server = createServer(app);
const { emitPostEvent } = attachSocketServer(server);
app.locals.emitPostEvent = emitPostEvent;

server.listen(port, '127.0.0.1', () => {
  process.stdout.write(`Mock API & Socket.IO: http://127.0.0.1:${port}\n`);
});
