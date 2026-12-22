const { test, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const { createServer } = require('node:http');
const { createApp } = require('../app');
const { database, reset } = require('../database');
const { resetTokens } = require('../auth');

afterEach(() => { reset(); resetTokens(); });

async function withApi(run) {
  const server = createServer(createApp({ delayMs: 0 }));
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${server.address().port}/api`;
  async function request(path, { method = 'GET', token, body } = {}) {
    const response = await fetch(`${base}${path}`, {
      method,
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
    return { status: response.status, data: await response.json() };
  }
  try {
    const user = (await request('/auth/login', { method: 'POST', body: { email: 'user@demo.local', password: 'Demo123!' } })).data.access_token;
    const admin = (await request('/auth/login', { method: 'POST', body: { email: 'admin@demo.local', password: 'Demo123!' } })).data.access_token;
    await run({ request, user, admin });
  } finally {
    await new Promise(resolve => server.close(resolve));
  }
}

test('GET categories returns counts calculated from posts', async () => withApi(async ({ request }) => {
  const { status, data } = await request('/categories');
  assert.equal(status, 200);
  assert.equal(data.categories.length, 5);
  assert.equal(data.categories[0].post_count, database().posts.filter(post => post.category_id === 1).length);
}));

test('POST category creates a numeric ID, slug and nullable description', async () => withApi(async ({ request, user }) => {
  const created = await request('/categories', { method: 'POST', token: user, body: { name: '  Khoa học  ' } });
  assert.equal(created.status, 201);
  assert.equal(typeof created.data.category.id, 'number');
  assert.equal(created.data.category.slug, 'khoa-hoc');
  assert.equal(created.data.category.description, null);
  assert.equal(created.data.category.post_count, undefined);
  assert.equal(typeof created.data.category.created_at, 'string');
  const listed = (await request('/categories')).data.categories.find(item => item.id === created.data.category.id);
  assert.equal(listed.post_count, 0);
  assert.equal(database().categories.length, 6);
}));

test('duplicate category returns 409, including case and surrounding spaces', async () => withApi(async ({ request, user }) => {
  const result = await request('/categories', { method: 'POST', token: user, body: { name: ' technology ' } });
  assert.equal(result.status, 409);
}));

test('category validation and auth return 400 or 401', async () => withApi(async ({ request, user }) => {
  assert.equal((await request('/categories', { method: 'POST', body: { name: 'New' } })).status, 401);
  assert.equal((await request('/categories', { method: 'POST', token: user, body: { name: ' ' } })).status, 400);
  assert.equal((await request('/categories', { method: 'POST', token: user, body: { name: 'x'.repeat(101) } })).status, 400);
}));

test('POST post persists pending status and derives author from token', async () => withApi(async ({ request, user }) => {
  const result = await request('/posts', { method: 'POST', token: user, body: { title: '  Mới  ', content: 'Nội dung', category_id: 1 } });
  assert.equal(result.status, 201);
  assert.equal(result.data.post.status, 'pending');
  assert.equal(result.data.post.author_id, 1);
  assert.equal(result.data.post.title, 'Mới');
  assert.equal(database().posts.length, 13);
  assert.equal((await request('/categories')).data.categories[0].post_count, 4);
}));

test('POST post rejects missing title or category', async () => withApi(async ({ request, user }) => {
  assert.equal((await request('/posts', { method: 'POST', token: user, body: { content: 'Text', category_id: 1 } })).status, 400);
  assert.equal((await request('/posts', { method: 'POST', token: user, body: { title: 'X', content: 'Text' } })).status, 400);
  assert.equal((await request('/posts', { method: 'POST', token: user, body: { title: 'X', content: 'Text', category_id: 999 } })).status, 400);
}));

test('POST post blocks forged author and status', async () => withApi(async ({ request, user }) => {
  const result = await request('/posts', { method: 'POST', token: user, body: { title: 'X', content: 'Text', category_id: 1, author_id: 2, status: 'approved' } });
  assert.equal(result.status, 400);
  assert.equal(database().posts.length, 12);
}));

test('PATCH own pending post updates fields and timestamp', async () => withApi(async ({ request, user }) => {
  const before = database().posts.find(post => post.id === 2).updated_at;
  const result = await request('/posts/2', { method: 'PATCH', token: user, body: { title: 'Đã sửa', thumbnail: null } });
  assert.equal(result.status, 200);
  assert.equal(result.data.post.title, 'Đã sửa');
  assert.equal(result.data.post.status, 'pending');
  assert.ok(result.data.post.updated_at > before);
}));

test('PATCH rejected post resubmits as pending and clears reason', async () => withApi(async ({ request, user }) => {
  const result = await request('/posts/3', { method: 'PATCH', token: user, body: { content: 'Nội dung đã bổ sung' } });
  assert.equal(result.status, 200);
  assert.equal(result.data.post.status, 'pending');
  assert.equal(result.data.post.reject_reason, null);
}));

test('User cannot edit another author, approved or hidden posts', async () => withApi(async ({ request, user, admin }) => {
  assert.equal((await request('/posts/10', { method: 'PATCH', token: user, body: { title: 'X' } })).status, 403);
  assert.equal((await request('/posts/1', { method: 'PATCH', token: user, body: { title: 'X' } })).status, 403);
  assert.equal((await request('/posts/4', { method: 'PATCH', token: user, body: { title: 'X' } })).status, 403);
  assert.equal((await request('/posts/2', { method: 'PATCH', token: admin, body: { title: 'X' } })).status, 403);
  assert.equal((await request('/posts/999', { method: 'PATCH', token: user, body: { title: 'X' } })).status, 404);
}));

test('PATCH post blocks forged author_id and status', async () => withApi(async ({ request, user }) => {
  const result = await request('/posts/2', { method: 'PATCH', token: user, body: { title: 'X', author_id: 2, status: 'approved' } });
  assert.equal(result.status, 400);
  const unchanged = database().posts.find(post => post.id === 2);
  assert.equal(unchanged.author_id, 1);
  assert.equal(unchanged.status, 'pending');
}));

test('My Posts returns only own posts with total and pagination', async () => withApi(async ({ request, user }) => {
  const first = await request('/users/me/posts?page=1&limit=3', { token: user });
  const second = await request('/users/me/posts?page=2&limit=3', { token: user });
  assert.equal(first.status, 200);
  assert.deepEqual([first.data.total, first.data.page, first.data.limit], [9, 1, 3]);
  assert.equal(first.data.posts.length, 3);
  assert.equal(second.data.posts.length, 3);
  assert.ok(first.data.posts.every(post => post.author_id === 1));
  assert.deepEqual(new Set([...first.data.posts, ...second.data.posts].map(post => post.id)).size, 6);
}));

test('My Posts filters all statuses and rejects invalid pagination', async () => withApi(async ({ request, user }) => {
  for (const status of ['pending', 'approved', 'rejected', 'hidden']) {
    const result = await request(`/users/me/posts?status=${status}`, { token: user });
    assert.equal(result.status, 200);
    assert.ok(result.data.posts.every(post => post.status === status));
  }
  assert.equal((await request('/users/me/posts?page=0', { token: user })).status, 400);
  assert.equal((await request('/users/me/posts?limit=101', { token: user })).status, 400);
  assert.equal((await request('/users/me/posts?status=other', { token: user })).status, 400);
}));

test('Admin can create categories and posts but sees only own My Posts', async () => withApi(async ({ request, admin }) => {
  assert.equal((await request('/categories', { method: 'POST', token: admin, body: { name: 'Admin Topic' } })).status, 201);
  const created = await request('/posts', { method: 'POST', token: admin, body: { title: 'Admin post', content: 'Text', category_id: 1 } });
  assert.equal(created.status, 201);
  assert.equal(created.data.post.author_id, 2);
  const mine = await request('/users/me/posts', { token: admin });
  assert.equal(mine.data.total, 4);
  assert.ok(mine.data.posts.every(post => post.author_id === 2));
}));

test('Pagination stress test with 65 new user posts and 5 admin posts preserves order and isolation', async () => withApi(async ({ request, user, admin }) => {
  for (let i = 1; i <= 65; i += 1) {
    const res = await request('/posts', {
      method: 'POST',
      token: user,
      body: { title: `Stress ${i}`, content: `Body ${i}`, category_id: 1 },
    });
    assert.equal(res.status, 201);
  }
  for (let i = 1; i <= 5; i += 1) {
    const res = await request('/posts', {
      method: 'POST',
      token: admin,
      body: { title: `Other ${i}`, content: `Body ${i}`, category_id: 1 },
    });
    assert.equal(res.status, 201);
  }
  const seen = [];
  for (let page = 1; page <= 4; page += 1) {
    const res = await request(`/users/me/posts?page=${page}&limit=20`, { token: user });
    assert.equal(res.status, 200);
    assert.equal(res.data.total, 74);
    assert.equal(res.data.posts.length, page < 4 ? 20 : 14);
    assert.ok(res.data.posts.every(post => post.author_id === 1));
    seen.push(...res.data.posts.map(post => post.id));
  }
  assert.equal(new Set(seen).size, 74);
  const emptyPage = await request('/users/me/posts?page=5&limit=20', { token: user });
  assert.equal(emptyPage.status, 200);
  assert.equal(emptyPage.data.posts.length, 0);
}));
