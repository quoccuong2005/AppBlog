const { randomUUID } = require('node:crypto');
const { database } = require('./database');

const accessTokens = new Map();
const refreshTokens = new Map();

function publicUser(user) {
  const { password, ...profile } = user;
  return profile;
}

function issueTokens(userId) {
  const access_token = `mock-access-${randomUUID()}`;
  const refresh_token = `mock-refresh-${randomUUID()}`;
  accessTokens.set(access_token, userId);
  refreshTokens.set(refresh_token, userId);
  return { access_token, refresh_token };
}

function userForAccess(token) {
  const userId = accessTokens.get(token);
  return database().users.find(user => user.id === userId && user.is_active);
}

function requireAuth(req, res, next) {
  const token = /^Bearer (.+)$/.exec(req.get('Authorization') || '')?.[1];
  const user = token && userForAccess(token);
  if (!user) return res.status(401).json({ message: 'Phiên đăng nhập không hợp lệ.' });
  req.user = user;
  next();
}

function requireAdmin(req, res, next) {
  if (req.user.role !== 'admin') return res.status(403).json({ message: 'Chỉ quản trị viên được phép.' });
  next();
}

function logout(refreshToken) {
  const userId = refreshTokens.get(refreshToken);
  refreshTokens.delete(refreshToken);
  if (userId) {
    for (const [token, id] of accessTokens) {
      if (id === userId) accessTokens.delete(token);
    }
  }
}

function resetTokens() {
  accessTokens.clear();
  refreshTokens.clear();
}

module.exports = { publicUser, issueTokens, userForAccess, requireAuth, requireAdmin, refreshTokens, logout, resetTokens };
