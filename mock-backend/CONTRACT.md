# TV3 Mock API Contract

Base URL: `http://localhost:4000/api` trên iOS Simulator. JSON cho request và response. Độ trễ mặc định 300 ms. Đây là hợp đồng **mock**, không phải mô tả response production.

## Hạ tầng và xác thực (đã triển khai)

| Method/path | Request | Response | Quyền |
| --- | --- | --- | --- |
| `GET /health` | — | `{ "mode": "mock", "ok": true }` | Công khai |
| `POST /auth/login` | `{ "email", "password" }` | `{ "access_token", "refresh_token" }` | Công khai |
| `GET /auth/me` | Bearer token | `{ "user": { "id", "name", "email", "role", "avatar", "is_active" } }` | User/Admin |
| `POST /auth/refresh-token` | `{ "refresh_token" }` | Cặp token mới | Công khai với refresh token hợp lệ |
| `POST /auth/logout` | `{ "refresh_token" }` | `{ "message" }` | Công khai |
| `POST /mock/reset` | Bearer token | `{ "message", "counts" }`; thu hồi mọi token | Admin |

Token chỉ tồn tại trong bộ nhớ của tiến trình mock. Các trường `password` không xuất hiện trong `/auth/me`. Đăng nhập sai trả `401`; request thiếu email hoặc password đúng kiểu trả `400`; thiếu/sai Bearer token trả `401`; User gọi reset trả `403`. Route chưa triển khai trả `404`.

## Posts & Categories (đã triển khai)

| Method/path | Request | Response | Quyền |
| --- | --- | --- | --- |
| `GET /categories` | — | `{ "categories": Category[] }` | Công khai |
| `POST /categories` | `{ "name": string, "description"?: string \| null }` | `201 { "category": Category }` | User/Admin |
| `POST /posts` | `{ "title": string, "content": string, "category_id": number, "thumbnail"?: string \| null }` | `201 { "post": Post }` | User/Admin |
| `PATCH /posts/:id` | Ít nhất một trong bốn trường trên | `200 { "post": Post }` | Tác giả của bài |
| `GET /users/me/posts?page=1&limit=20&status=...` | Query `page`, `limit`, `status` tùy chọn | `{ "posts": Post[], "total": number, "page": number, "limit": number }` | User/Admin |

`Category = { id: number, name: string, slug: string, description: string | null, post_count: number }`. `post_count` được tính từ database hiện tại, gồm mọi trạng thái bài viết. Tên được trim, dài 1–100 ký tự, trùng tên sau trim và so sánh không phân biệt hoa thường trả `409`. Server sinh slug duy nhất.

`Post = { id: number, title: string, content: string, category_id: number, thumbnail: string | null, status: 'pending' | 'approved' | 'rejected' | 'hidden', author_id: number, reject_reason: string | null, comment_locked: boolean, created_at: string, updated_at: string }`. Server tự gán `author_id`, `status` và thời gian; request chứa trường ngoài `title`, `content`, `category_id`, `thumbnail` trả `400`. Tạo bài bắt buộc cả `title`, `content`, `category_id` hợp lệ. `thumbnail` là URL HTTP(S) hoặc `null`.

Chỉ tác giả được sửa bài `pending` hoặc `rejected`. Sửa bài `rejected` chuyển về `pending` và xóa lý do từ chối. Bài `approved`/`hidden` không sửa qua route này (`403`). Bài không tồn tại trả `404`. My Posts chỉ trả bài của người đăng nhập, mới nhất trước; `limit` từ 1–100, `page` từ 1, `status` thuộc bốn giá trị trên; tham số sai trả `400`.

## Hợp đồng dự kiến cho các module tiếp theo

Các route dưới đây **chưa được triển khai**. Chúng sẽ dùng request method và payload đã công bố trong Swagger; response JSON do Mock Backend định nghĩa thống nhất:

- `GET /posts/:postId/comments?page&limit` → `{ "comments": Comment[], "total": number, "page": number, "limit": number }`; `replies` lồng nhau. Các mutation bình luận trả object `comment` hoặc thông báo khi xóa.
- `GET /admin/reports` → `{ "reports": Report[], "total": number, "page": number, "limit": number }`; `PATCH /admin/reports/:id/resolve` → `{ "report": Report }`.
- `GET /admin/comments` → `{ "comments": Comment[], "total": number, "page": number, "limit": number }`; `DELETE /admin/comments/:id` → `{ "message": string }`.

Mọi mutation sau này phải cập nhật database trong bộ nhớ. Lỗi dùng `{ "message": string }` với HTTP `400`, `401`, `403`, `404`, `409` tùy trường hợp. Không suy diễn các response này là hợp đồng production.
