# TV3 – Module 7: Socket.IO Contract & Production Verification

Ngày kiểm tra: 2026-12-16  
Production REST: `https://blogbackend-weld.vercel.app/api`  
Production Socket.IO: `https://blogbackend-weld.vercel.app` (path: `/socket.io`)

## 1. Kết nối & Transport (Đã kiểm chứng thực tế trên Production)

- **Handshake không yêu cầu JWT**: Kết nối trực tiếp tới `https://blogbackend-weld.vercel.app`, path `/socket.io`.
- **Thử nghiệm với `transports: ['polling', 'websocket']`**:
  - Kết quả: **FAIL** (`CONNECT_ERROR: xhr post error 400`) khi chạy qua HTTP long-polling.
  - Nguyên nhân: Hạ tầng Production (Vercel / stateless routing) không duy trì sticky session cho HTTP long-polling.
- **Thử nghiệm với `transports: ['websocket']`**:
  - Kết quả: **CONNECTED** (`id: 'T-MqePmdJ7fZ94n_AAAC'`, `transport: 'websocket'`).
  - Đã emit `join_post(9)` và `leave_post(9)` trên bài viết công khai hợp lệ (`id: 9`) và ngắt kết nối (`io client disconnect`).
- **Kết luận**: Client phải cấu hình `transports: ['websocket']` khi kết nối Socket.IO. Việc `socket.connect()` và `join_post` thành công chưa chứng minh toàn bộ server event realtime trên Production (chưa gửi mutation lên Production khi chưa được phép).

## 2. Client → Server Events

| Event | Payload | Ghi chú |
|---|---|---|
| `join_post` | `postId` (`number` trực tiếp) | Gửi khi mở `PostDetailScreen` (connected) hoặc khi reconnect |
| `leave_post` | `postId` (`number` trực tiếp) | Gửi khi rời màn hình, đổi bài hoặc background nếu đang connected |

## 3. Server → Client Events

| Event | Payload Contract | Xử lý phía Client |
|---|---|---|
| `new_comment` | `{ id, content, parent_id, created_at, user_name, user_avatar }` | Validate runtime; bỏ qua nếu `id` đã tồn tại trong cây bình luận, ngược lại đồng bộ lại qua `GET /posts/:postId/comments` |
| `update_comment` | `{ id, content }` | Validate runtime; nếu `id` đang có trong danh sách thì đồng bộ lại qua REST |
| `delete_comment` | `{ id }` | Validate runtime (dùng cho cả xóa và ẩn comment); đồng bộ lại qua REST để cập nhật cây replies & `total` |
| `show_comment` | `{ id }` | Validate runtime; đồng bộ lại qua REST để khôi phục bình luận |
