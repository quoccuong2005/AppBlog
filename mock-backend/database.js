const demoPassword = 'Demo123!';

const users = [
  { id: 1, name: 'Demo User', email: 'user@demo.local', role: 'user', avatar: null, is_active: true, password: demoPassword },
  { id: 2, name: 'Demo Admin', email: 'admin@demo.local', role: 'admin', avatar: null, is_active: true, password: demoPassword },
];
const categoryNames = ['Technology', 'Programming', 'Lifestyle', 'Education', 'Business'];
const categories = categoryNames.map((name, index) => ({
  id: index + 1,
  name,
  slug: name.toLowerCase(),
  description: null,
}));
const statuses = ['approved', 'pending', 'rejected', 'hidden'];
const posts = Array.from({ length: 12 }, (_, index) => ({
  id: index + 1,
  title: `Bài viết mẫu ${index + 1}`,
  content: `Nội dung minh họa cho bài viết ${index + 1}.`,
  category_id: (index % categories.length) + 1,
  thumbnail: null,
  status: statuses[index % statuses.length],
  author_id: index < 9 ? 1 : 2,
  reject_reason: index % statuses.length === 2 ? 'Cần bổ sung nguồn tham khảo.' : null,
  comment_locked: false,
  created_at: new Date(Date.UTC(2026, 0, index + 1)).toISOString(),
  updated_at: new Date(Date.UTC(2026, 0, index + 1)).toISOString(),
}));
const comments = Array.from({ length: 20 }, (_, index) => ({
  id: index + 1,
  post_id: (index % 3) * 4 + 1,
  user_id: index % 2 ? 2 : 1,
  parent_id: index < 9 ? null : index < 16 ? index - 8 : index - 5,
  content: `Bình luận mẫu ${index + 1}`,
  is_hidden: index === 3 || index === 12,
  created_at: new Date(Date.UTC(2026, 1, index + 1)).toISOString(),
  updated_at: new Date(Date.UTC(2026, 1, index + 1)).toISOString(),
}));
const reports = Array.from({ length: 8 }, (_, index) => ({
  id: index + 1,
  target_type: index % 2 ? 'comment' : 'post',
  target_id: index % 2 ? index + 1 : (index % 3) * 4 + 1,
  reporter_id: index % 2 ? 1 : 2,
  reason: `Lý do báo cáo mẫu ${index + 1}`,
  status: index < 5 ? 'pending' : index < 7 ? 'resolved' : 'dismissed',
  admin_note: index < 5 ? null : 'Đã xem xét báo cáo.',
  created_at: new Date(Date.UTC(2026, 2, index + 1)).toISOString(),
}));

function seed() {
  return JSON.parse(JSON.stringify({ users, categories, posts, comments, reports }));
}

let data = seed();

function reset() {
  data = seed();
  return data;
}

function database() {
  return data;
}

module.exports = { database, reset };
