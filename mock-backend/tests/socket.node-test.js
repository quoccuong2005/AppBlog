const test = require('node:test');
const assert = require('node:assert/strict');
const { createServer } = require('node:http');
const { io: createClient } = require('socket.io-client');
const { createApp } = require('../app');
const { attachSocketServer } = require('../socket');
const { reset } = require('../database');
const { resetTokens } = require('../auth');

async function withSocketServer(run) {
  reset();
  resetTokens();
  const app = createApp({ delayMs: 0 });
  const server = createServer(app);
  const { io, emitPostEvent } = attachSocketServer(server);
  app.locals.emitPostEvent = emitPostEvent;

  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;
  const clients = [];

  async function connectClient(postId) {
    const client = createClient(baseUrl, {
      path: '/socket.io',
      transports: ['websocket'],
      reconnection: false,
    });
    clients.push(client);
    await new Promise((resolve, reject) => {
      client.on('connect', resolve);
      client.on('connect_error', reject);
    });
    if (postId !== undefined) {
      client.emit('join_post', postId);
      await new Promise(r => setTimeout(r, 40));
    }
    return client;
  }

  async function request(path, { method = 'GET', token, body } = {}) {
    const headers = token ? { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' } : { 'Content-Type': 'application/json' };
    const res = await fetch(`${baseUrl}/api${path}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });
    return { status: res.status, data: await res.json() };
  }

  try {
    const user = (await request('/auth/login', { method: 'POST', body: { email: 'user@demo.local', password: 'Demo123!' } })).data.access_token;
    const admin = (await request('/auth/login', { method: 'POST', body: { email: 'admin@demo.local', password: 'Demo123!' } })).data.access_token;
    await run({ connectClient, request, user, admin });
  } finally {
    for (const client of clients) client.disconnect();
    await new Promise(resolve => io.close(resolve));
  }
}

test('two clients in the same room receive comment lifecycle events and other rooms stay isolated', async () =>
  withSocketServer(async ({ connectClient, request, user, admin }) => {
    const c1 = await connectClient(1);
    const c2 = await connectClient(1);
    const otherRoom = await connectClient(5);

    const events1 = [];
    const events2 = [];
    const otherEvents = [];

    for (const name of ['new_comment', 'update_comment', 'delete_comment', 'show_comment']) {
      c1.on(name, payload => events1.push({ name, payload }));
      c2.on(name, payload => events2.push({ name, payload }));
      otherRoom.on(name, payload => otherEvents.push({ name, payload }));
    }

    // Create -> new_comment
    const created = await request('/posts/1/comments', { method: 'POST', token: user, body: { content: 'Socket test' } });
    assert.equal(created.status, 201);
    const commentId = created.data.comment.id;

    // Update -> update_comment
    const updated = await request(`/comments/${commentId}`, { method: 'PATCH', token: user, body: { content: 'Socket updated' } });
    assert.equal(updated.status, 200);

    // Hide -> delete_comment, then Show -> show_comment
    assert.equal((await request(`/comments/${commentId}/hide`, { method: 'PATCH', token: admin })).status, 200);
    assert.equal((await request(`/comments/${commentId}/hide`, { method: 'PATCH', token: admin })).status, 200);

    // Rejected mutation must NOT emit
    assert.equal((await request('/posts/1/comments', { method: 'POST', token: user, body: { content: '   ' } })).status, 400);

    // Delete -> delete_comment
    assert.equal((await request(`/comments/${commentId}`, { method: 'DELETE', token: user })).status, 200);

    await new Promise(r => setTimeout(r, 80));

    assert.deepEqual(events1.map(e => e.name), ['new_comment', 'update_comment', 'delete_comment', 'show_comment', 'delete_comment']);
    assert.deepEqual(events2.map(e => e.name), ['new_comment', 'update_comment', 'delete_comment', 'show_comment', 'delete_comment']);
    assert.equal(otherEvents.length, 0);
  }));

test('d20f099: /admin/comments delete and report resolution emit no Socket.IO event', async () =>
  withSocketServer(async ({ connectClient, request, user, admin }) => {
    const client = await connectClient(1);
    const events = [];
    for (const name of ['new_comment', 'update_comment', 'delete_comment', 'show_comment']) {
      client.on(name, payload => events.push({ name, payload }));
    }
    const { database } = require('../database');
    const now = new Date().toISOString();
    const nextId = () => Math.max(0, ...database().comments.map(item => item.id)) + 1;
    const a = { id: nextId(), post_id: 1, user_id: 1, parent_id: null, content: 'a', is_hidden: false, created_at: now, updated_at: now };
    database().comments.push(a);
    const b = { ...a, id: nextId(), content: 'b' };
    database().comments.push(b);
    assert.equal((await request(`/admin/comments/${a.id}`, { method: 'DELETE', token: admin })).status, 200);
    const reported = await request(`/comments/${b.id}/report`, { method: 'POST', token: admin, body: { reason: 'spam' } });
    assert.equal(reported.status, 201);
    const resolved = await request(`/admin/reports/${reported.data.report.id}/resolve`, { method: 'PATCH', token: admin, body: { action: 'hide_comment' } });
    assert.equal(resolved.status, 200);
    await new Promise(r => setTimeout(r, 80));
    assert.deepEqual(events, []);
    assert.ok(user);
  }));
