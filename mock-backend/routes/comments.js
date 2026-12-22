const express = require('express');
const {database} = require('../database');
const {requireAuth} = require('../auth');
const router = express.Router();
const fail = (res, status, message) => res.status(status).json({message});
const positive = value => { const id = Number(value); return Number.isSafeInteger(id) && id > 0 ? id : null; };
const post = id => database().posts.find(item => item.id === positive(id));
const comment = id => database().comments.find(item => item.id === positive(id));
const validText = value => typeof value === 'string' && value.trim().length > 0 && value.trim().length <= 2000;
function view(item) {
  const user = database().users.find(entry => entry.id === item.user_id);
  return {...item, user_name: user?.name ?? 'Ẩn danh', user_avatar: user?.avatar ?? null};
}
router.get('/posts/:postId/comments', (req, res) => {
  const target = post(req.params.postId);
  if (!target || target.status !== 'approved') return fail(res, 404, 'Không tìm thấy bài viết công khai.');
  const page = req.query.page === undefined ? 1 : positive(req.query.page);
  const limit = req.query.limit === undefined ? 20 : positive(req.query.limit);
  if (!page || !limit || limit > 100) return fail(res, 400, 'Phân trang không hợp lệ.');
  // Contract d20f099: hidden comments are not public; total counts visible roots;
  // order created_at ASC, id ASC; envelope {comments,total,page}.
  const order = (a, b) => a.created_at.localeCompare(b.created_at) || a.id - b.id;
  const all = database().comments.filter(item => item.post_id === target.id && !item.is_hidden).sort(order);
  const roots = all.filter(item => !item.parent_id);
  const nested = (item, trail = new Set()) => {
    if (trail.has(item.id)) return null;
    const next = new Set(trail); next.add(item.id);
    return {...view(item), replies: all.filter(child => child.parent_id === item.id).map(child => nested(child, next)).filter(Boolean)};
  };
  res.json({comments: roots.slice((page - 1) * limit, page * limit).map(item => nested(item)), total: roots.length, page});
});
router.post('/posts/:postId/comments', requireAuth, (req, res) => {
  const target = post(req.params.postId);
  if (!target || target.status !== 'approved') return fail(res, 404, 'Không tìm thấy bài viết công khai.');
  if (target.comment_locked) return fail(res, 403, 'Bình luận đã bị khóa.');
  if (!validText(req.body?.content)) return fail(res, 400, 'Nội dung không hợp lệ.');
  const parent = req.body.parent_id === undefined ? null : comment(req.body.parent_id);
  // Contract d20f099: any depth; parent must belong to the same post and not be hidden.
  if (req.body.parent_id !== undefined && (!parent || parent.post_id !== target.id || parent.is_hidden)) return fail(res, 400, 'Comment cha không hợp lệ.');
  const now = new Date().toISOString();
  const item = {id: Math.max(0,...database().comments.map(entry => entry.id)) + 1, post_id: target.id, user_id: req.user.id, parent_id: parent?.id ?? null, content: req.body.content.trim(), is_hidden: false, created_at: now, updated_at: now};
  database().comments.push(item);
  const full = view(item);
  req.app.locals.emitPostEvent?.(target.id, 'new_comment', {
    id: full.id,
    content: full.content,
    parent_id: full.parent_id,
    created_at: full.created_at,
    user_name: full.user_name,
    user_avatar: full.user_avatar,
  });
  return res.status(201).json({comment: full});
});
router.patch('/comments/:id', requireAuth, (req, res) => {
  const item = comment(req.params.id);
  if (!item) return fail(res, 404, 'Không tìm thấy bình luận.');
  if (item.user_id !== req.user.id) return fail(res, 403, 'Không có quyền sửa.');
  if (!validText(req.body?.content)) return fail(res, 400, 'Nội dung không hợp lệ.');
  item.content = req.body.content.trim(); item.updated_at = new Date().toISOString();
  req.app.locals.emitPostEvent?.(item.post_id, 'update_comment', {id: item.id, content: item.content});
  return res.json({comment: view(item)});
});
router.delete('/comments/:id', requireAuth, (req, res) => {
  const item = comment(req.params.id);
  if (!item) return fail(res, 404, 'Không tìm thấy bình luận.');
  if (item.user_id !== req.user.id && req.user.role !== 'admin') return fail(res, 403, 'Không có quyền xóa.');
  const ids = new Set([item.id]);
  let changed = true;
  while (changed) { changed = false; for (const child of database().comments) if (ids.has(child.parent_id) && !ids.has(child.id)) { ids.add(child.id); changed = true; } }
  database().comments = database().comments.filter(entry => !ids.has(entry.id));
  req.app.locals.emitPostEvent?.(item.post_id, 'delete_comment', {id: item.id});
  return res.json({message: 'Đã xóa bình luận.'});
});
router.patch('/comments/:id/hide', requireAuth, (req, res) => {
  const item = comment(req.params.id);
  if (!item) return fail(res, 404, 'Không tìm thấy bình luận.');
  // Contract d20f099: comment author, post author or admin; each call toggles is_hidden.
  const owner = database().posts.find(entry => entry.id === item.post_id);
  if (item.user_id !== req.user.id && owner?.author_id !== req.user.id && req.user.role !== 'admin') return fail(res, 403, 'Không có quyền ẩn bình luận.');
  item.is_hidden = !item.is_hidden; item.updated_at = new Date().toISOString();
  req.app.locals.emitPostEvent?.(item.post_id, item.is_hidden ? 'delete_comment' : 'show_comment', {id: item.id});
  return res.json({comment: view(item)});
});
router.post('/comments/:id/report', requireAuth, (req, res) => {
  const item = comment(req.params.id);
  if (!item) return fail(res, 404, 'Không tìm thấy bình luận.');
  if (!validText(req.body?.reason)) return fail(res, 400, 'Lý do không hợp lệ.');
  if (database().reports.some(report => report.target_type === 'comment' && report.target_id === item.id && report.reporter_id === req.user.id)) return fail(res, 409, 'Bạn đã báo cáo bình luận này.');
  const report = {id: Math.max(0,...database().reports.map(entry => entry.id)) + 1, target_type:'comment', target_id:item.id, reporter_id:req.user.id, reason:req.body.reason.trim(), status:'pending', admin_note:null, created_at:new Date().toISOString()};
  database().reports.push(report); return res.status(201).json({report});
});
module.exports = router;
