const express = require('express');
const { database } = require('../database');
const { requireAuth } = require('../auth');

const router = express.Router();
const statuses = new Set(['pending', 'approved', 'rejected', 'hidden']);

function error(res, status, message) {
  return res.status(status).json({ message });
}

function positiveInt(value) {
  const number = Number(value);
  return Number.isSafeInteger(number) && number > 0 ? number : null;
}

function categoryView(category) {
  return {
    ...category,
    post_count: database().posts.filter(post => post.category_id === category.id).length,
  };
}

function slugFor(name) {
  const base = name.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/đ/g, 'd').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const slug = base || 'category';
  const used = new Set(database().categories.map(item => item.slug));
  if (!used.has(slug)) return slug;
  let suffix = 2;
  while (used.has(`${slug}-${suffix}`)) suffix += 1;
  return `${slug}-${suffix}`;
}

function validText(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

function validatePostFields(body, creating) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return 'Body phải là JSON object.';
  if (Object.keys(body).some(key => !['title', 'content', 'category_id', 'thumbnail'].includes(key))) return 'Body chứa trường không được phép.';
  if (creating && (!validText(body.title) || !validText(body.content))) return 'Tiêu đề và nội dung là bắt buộc.';
  if (!creating && Object.keys(body).length === 0) return 'Cần ít nhất một trường để cập nhật.';
  if ('title' in body && !validText(body.title)) return 'Tiêu đề không hợp lệ.';
  if ('content' in body && !validText(body.content)) return 'Nội dung không hợp lệ.';
  if ((creating || 'category_id' in body) &&
      (!positiveInt(body.category_id) || !database().categories.some(item => item.id === body.category_id))) return 'Danh mục không hợp lệ.';
  if ('thumbnail' in body && body.thumbnail !== null &&
      (typeof body.thumbnail !== 'string' || !/^https?:\/\//i.test(body.thumbnail))) return 'Ảnh bìa phải là URL hoặc null.';
  return null;
}

router.get('/categories', (_req, res) => {
  res.json({ categories: database().categories.map(categoryView) });
});

router.post('/categories', requireAuth, (req, res) => {
  const body = req.body;
  if (!body || typeof body !== 'object' || Array.isArray(body) || !validText(body.name) || body.name.trim().length > 100 ||
      (body.description !== undefined && body.description !== null && typeof body.description !== 'string')) {
    return error(res, 400, 'Tên danh mục không hợp lệ (1–100 ký tự).');
  }
  const name = body.name.trim();
  if (database().categories.some(item => item.name.toLocaleLowerCase('vi') === name.toLocaleLowerCase('vi'))) {
    return error(res, 409, 'Danh mục đã tồn tại.');
  }
  const now = new Date().toISOString();
  const category = {
    id: Math.max(0, ...database().categories.map(item => item.id)) + 1,
    name,
    slug: slugFor(name),
    description: body.description ?? null,
    created_at: now,
    updated_at: now,
  };
  database().categories.push(category);
  // Production contract (verified 2026-12-22 via GET /api/categories/ai): the stored
  // row is returned without post_count; post_count is only computed by GET /categories.
  res.status(201).json({ category });
});

router.post('/posts', requireAuth, (req, res) => {
  const issue = validatePostFields(req.body, true);
  if (issue) return error(res, 400, issue);
  const now = new Date().toISOString();
  const post = {
    id: Math.max(0, ...database().posts.map(item => item.id)) + 1,
    title: req.body.title.trim(), content: req.body.content.trim(),
    category_id: req.body.category_id, thumbnail: req.body.thumbnail ?? null,
    status: 'pending', author_id: req.user.id, reject_reason: null,
    comment_locked: false, created_at: now, updated_at: now,
  };
  database().posts.push(post);
  res.status(201).json({ post });
});

router.patch('/posts/:id', requireAuth, (req, res) => {
  const id = positiveInt(req.params.id);
  if (!id) return error(res, 400, 'ID bài viết không hợp lệ.');
  const post = database().posts.find(item => item.id === id);
  if (!post) return error(res, 404, 'Không tìm thấy bài viết.');
  if (post.author_id !== req.user.id) return error(res, 403, 'Bạn không sở hữu bài viết này.');
  if (!['pending', 'rejected'].includes(post.status)) return error(res, 403, 'Trạng thái bài viết không cho phép chỉnh sửa.');
  const issue = validatePostFields(req.body, false);
  if (issue) return error(res, 400, issue);
  if ('title' in req.body) post.title = req.body.title.trim();
  if ('content' in req.body) post.content = req.body.content.trim();
  if ('category_id' in req.body) post.category_id = req.body.category_id;
  if ('thumbnail' in req.body) post.thumbnail = req.body.thumbnail;
  post.status = 'pending';
  post.reject_reason = null;
  post.updated_at = new Date().toISOString();
  res.json({ post });
});

router.get('/users/me/posts', requireAuth, (req, res) => {
  const page = req.query.page === undefined ? 1 : positiveInt(req.query.page);
  const limit = req.query.limit === undefined ? 20 : positiveInt(req.query.limit);
  if (!page || !limit || limit > 100 || (req.query.status !== undefined && !statuses.has(req.query.status))) {
    return error(res, 400, 'Bộ lọc hoặc phân trang không hợp lệ.');
  }
  const filtered = database().posts.filter(post => post.author_id === req.user.id &&
    (req.query.status === undefined || post.status === req.query.status));
  filtered.sort((a, b) => b.created_at.localeCompare(a.created_at) || b.id - a.id);
  res.json({ posts: filtered.slice((page - 1) * limit, page * limit), total: filtered.length, page, limit });
});

router.get('/users/me/posts/:id', requireAuth, (req, res) => {
  const id = positiveInt(req.params.id);
  if (!id) return error(res, 400, 'ID bài viết không hợp lệ.');
  const post = database().posts.find(item => item.id === id);
  if (!post) return error(res, 404, 'Không tìm thấy bài viết.');
  if (post.author_id !== req.user.id) return error(res, 403, 'Bạn không sở hữu bài viết này.');
  res.json({ post });
});

module.exports = router;
