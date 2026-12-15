const { createServer } = require('node:http');
const { createApp } = require('./app');

const port = Number(process.env.MOCK_PORT || 4000);
const server = createServer(createApp());
server.listen(port, '127.0.0.1', () => {
  process.stdout.write(`Mock API: http://127.0.0.1:${port}/api\n`);
});
