const { test, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const { createServer } = require('node:http');
const { createApp } = require('../app');
const { database, reset } = require('../database');
const { resetTokens } = require('../auth');

afterEach(() => { reset(); resetTokens(); });

async function withServer(run) {
  const server = createServer(createApp({ delayMs: 0 }));
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  try {
    await run(`http://127.0.0.1:${server.address().port}/api`);
  } finally {
    await new Promise(resolve => server.close(resolve));
  }
}

async function login(base, email, password = 'Demo123!') {
  const response = await fetch(`${base}/auth/login`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  return { status: response.status, body: await response.json() };
}

test('seed has required counts and consistent comment parents', () => {
  const data = database();
  assert.equal(data.users.length, 2);
  assert.equal(data.categories.length, 5);
  assert.equal(data.posts.length, 12);
  assert.equal(data.comments.length, 20);
  assert.equal(data.reports.length, 8);
  for (const comment of data.comments) {
    if (comment.parent_id !== null) {
      const parent = data.comments.find(item => item.id === comment.parent_id);
      assert.ok(parent);
      assert.equal(parent.post_id, comment.post_id);
    }
  }
});

test('demo login, me, refresh, logout and admin role', async () => {
  await withServer(async base => {
    const user = await login(base, 'user@demo.local');
    assert.equal(user.status, 200);
    assert.ok(user.body.access_token.startsWith('mock-access-'));
    assert.ok(user.body.refresh_token.startsWith('mock-refresh-'));
    const me = await fetch(`${base}/auth/me`, { headers: { Authorization: `Bearer ${user.body.access_token}` } });
    assert.equal((await me.json()).user.role, 'user');
    const refreshed = await fetch(`${base}/auth/refresh-token`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh_token: user.body.refresh_token }),
    });
    assert.equal(refreshed.status, 200);
    const tokens = await refreshed.json();
    const logout = await fetch(`${base}/auth/logout`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh_token: tokens.refresh_token }),
    });
    assert.equal(logout.status, 200);
    const afterLogout = await fetch(`${base}/auth/me`, { headers: { Authorization: `Bearer ${tokens.access_token}` } });
    assert.equal(afterLogout.status, 401);
    const admin = await login(base, 'admin@demo.local');
    const adminMe = await fetch(`${base}/auth/me`, { headers: { Authorization: `Bearer ${admin.body.access_token}` } });
    assert.equal((await adminMe.json()).user.role, 'admin');
  });
});

test('invalid login and role protected reset', async () => {
  await withServer(async base => {
    assert.equal((await login(base, 'user@demo.local', 'wrong')).status, 401);
    const user = await login(base, 'user@demo.local');
    const admin = await login(base, 'admin@demo.local');
    const resetAsUser = await fetch(`${base}/mock/reset`, { method: 'POST', headers: { Authorization: `Bearer ${user.body.access_token}` } });
    assert.equal(resetAsUser.status, 403);
    const resetAsAdmin = await fetch(`${base}/mock/reset`, { method: 'POST', headers: { Authorization: `Bearer ${admin.body.access_token}` } });
    assert.equal(resetAsAdmin.status, 200);
    assert.equal((await resetAsAdmin.json()).counts.posts, 12);
    const revoked = await fetch(`${base}/auth/me`, { headers: { Authorization: `Bearer ${admin.body.access_token}` } });
    assert.equal(revoked.status, 401);
  });
});
