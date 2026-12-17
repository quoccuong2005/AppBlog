const express = require('express');
const { database, reset } = require('./database');
const auth = require('./auth');
const contentRoutes = require('./routes/content');
const commentRoutes = require('./routes/comments');
const adminModerationRoutes = require('./routes/adminModeration');

function createApp({ delayMs = 300, emitPostEvent } = {}) {
  const app = express();
  app.use(express.json());
  if (emitPostEvent) {
    app.locals.emitPostEvent = emitPostEvent;
  }
  app.use('/api', (req, res, next) => {
    if (delayMs === 0) return next();
    setTimeout(next, delayMs);
  });

  app.get('/api/health', (_req, res) => res.json({ mode: 'mock', ok: true }));
  app.post('/api/auth/login', (req, res) => {
    const { email, password } = req.body || {};
    if (typeof email !== 'string' || typeof password !== 'string') return res.status(400).json({ message: 'Thiếu email hoặc mật khẩu.' });
    const user = database().users.find(item => item.email === email.trim().toLowerCase() && item.password === password);
    if (!user || !user.is_active) return res.status(401).json({ message: 'Email hoặc mật khẩu không đúng.' });
    res.json(auth.issueTokens(user.id));
  });
  app.get('/api/auth/me', auth.requireAuth, (req, res) => res.json({ user: auth.publicUser(req.user) }));
  app.post('/api/auth/refresh-token', (req, res) => {
    const token = req.body?.refresh_token;
    const userId = auth.refreshTokens.get(token);
    const user = database().users.find(item => item.id === userId && item.is_active);
    if (!user) return res.status(401).json({ message: 'Refresh token không hợp lệ.' });
    auth.refreshTokens.delete(token);
    res.json(auth.issueTokens(user.id));
  });
  app.post('/api/auth/logout', (req, res) => {
    auth.logout(req.body?.refresh_token);
    res.json({ message: 'Đã đăng xuất.' });
  });
  app.post('/api/mock/reset', auth.requireAuth, auth.requireAdmin, (_req, res) => {
    const data = reset();
    auth.resetTokens();
    res.json({ message: 'Đã đặt lại dữ liệu mẫu.', counts: Object.fromEntries(Object.entries(data).map(([key, value]) => [key, value.length])) });
  });
  app.use('/api', contentRoutes);
  app.use('/api', commentRoutes);
  app.use('/api', adminModerationRoutes);
  app.use('/api', (_req, res) => res.status(404).json({ message: 'Mock endpoint chưa được triển khai.' }));
  return app;
}

module.exports = { createApp };
