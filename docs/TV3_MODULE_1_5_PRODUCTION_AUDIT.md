# TV3 – Full Production Integration Audit & Fix Report (Module 1–5)

Ngày cập nhật: 2026-12-15  
Repository: `AppBlog` (`/Users/nguyentrongtruong/Documents/AppBlog`)  
- Branch: `fix/tv3-production-compatibility`
- Base branch: `main` (`origin/main` @ `5aa843a`)
- Latest code checkpoint: `9e34c8d` (`9e34c8d1beb8190913bccc91740d9315d377e2ed`)
- Historical baseline commit: `1e9f376`
- Production API: `https://blogbackend-weld.vercel.app/api`

---

## A. Executive Summary & Root Cause Analysis

Đã xác minh trực tiếp bằng tài khoản Production thật (`nguyentrongtruong2005@gmail.com`) và tìm ra **nguyên nhân gốc rễ (Root Cause)** của cả 2 lỗi `"Máy chủ trả về bài viết không hợp lệ."`:

1. **Bug 1 (`MyPostsScreen` — `GET /api/users/me/posts`)**:
   - **Trước khi sửa**: `parsePost()` trong `src/api/post.api.ts` bắt buộc phải có `content`, `category_id`, `author_id`/`user_id`, `reject_reason`, `comment_locked`.
   - **Response Production thực tế**: `GET /api/users/me/posts` trả về dạng summary:
     `{ id, title, slug, status, view_count, is_pinned, thumbnail, created_at, updated_at, category_name, comment_count: "0" }` — **không trả** `content`, `category_id`, `author_id`, `reject_reason`, `comment_locked`, và `comment_count` là chuỗi số `"0"`.
2. **Bug 2 (`CreatePostScreen` — `POST /api/posts`, và `EditPostScreen` — `PATCH /api/posts/:id`)**:
   - **Response Production thực tế**: `POST /api/posts` trả HTTP `201` với `{ message, post: { id, title, slug, status, created_at } }`; `PATCH /api/posts/:id` trả HTTP `200` với `{ message, post: { id, title, slug, status } }`.
   - Cả 2 mutation đều đã **lưu thành công trên Production** (bài `"D"` `id: 6` và `"Hihi"` `id: 4, 5` đã nằm trong danh sách `GET /api/users/me/posts`), nhưng `parsePost()` ném lỗi vì thiếu các trường chi tiết.
3. **Vấn đề phụ khi sửa bài từ `MyPostsScreen`**:
   - Vì `GET /api/users/me/posts` trên Production không trả `content` và `category_id` (chỉ có `category_name`), `EditPostScreen` trước đây để trống `content` và chưa tự match `category_name`.

### Các thay đổi đã thực hiện (đã sửa)
- [content.models.ts](file:///Users/nguyentrongtruong/Documents/AppBlog/src/api/content.models.ts): Tách rõ DTO `PostSummary` và `PostMutationResult` (giữ `Post = PostSummary`, strict TypeScript, không dùng `any`, giữ tương thích Mock Backend).
- [post.api.ts](file:///Users/nguyentrongtruong/Documents/AppBlog/src/api/post.api.ts): Tách `parsePostSummary()` và `parsePostMutation()`, chuẩn hóa numeric string cho `view_count` / `comment_count` (`"0"` → `0`), giữ strict validation cho `id`, `title`, `status`, `created_at` và phân trang `total`/`page`/`limit`.
- [MyPostsScreen.tsx](file:///Users/nguyentrongtruong/Documents/AppBlog/src/screens/MyPostsScreen.tsx): Ưu tiên hiển thị `item.category_name` từ Production, fallback `categoryNames[item.category_id]`.
- [CategoryPicker.tsx](file:///Users/nguyentrongtruong/Documents/AppBlog/src/components/CategoryPicker.tsx), [PostForm.tsx](file:///Users/nguyentrongtruong/Documents/AppBlog/src/components/PostForm.tsx), [EditPostScreen.tsx](file:///Users/nguyentrongtruong/Documents/AppBlog/src/screens/EditPostScreen.tsx): Tự động chọn danh mục theo `category_name` khi mở `EditPostScreen` từ Production summary; cho phép sửa từng trường (`title`, `thumbnail`, `category_id`, hoặc nhập `content` mới) mà không ép nhập lại `content` cũ khi server không trả về.
- [CreatePostScreen.tsx](file:///Users/nguyentrongtruong/Documents/AppBlog/src/screens/CreatePostScreen.tsx): Nếu mutation thành công nhưng parser báo lỗi, đồng bộ sang `MyPosts` thay vì để người dùng bấm gửi trùng `POST`.
- [content-api.test.ts](file:///Users/nguyentrongtruong/Documents/AppBlog/__tests__/content-api.test.ts), [CreatePostScreen.test.tsx](file:///Users/nguyentrongtruong/Documents/AppBlog/__tests__/CreatePostScreen.test.tsx), [EditPostScreen.test.tsx](file:///Users/nguyentrongtruong/Documents/AppBlog/__tests__/EditPostScreen.test.tsx): Bổ sung fixture response Production thật, test đồng bộ chống gửi trùng `POST`, và test sửa `PostSummary` theo `category_name`.

---

## B. API Integration Matrix

| Module | Endpoint | API Source | Request verified | Response verified | Result |
|---|---|---|---|---|---|
| 1 | Models/Adapters (`parseCategory`, `parsePostSummary`, `parsePostMutation`) | Production (`src/api/`) | N/A | Đã đối chiếu toàn bộ response Production thật | **PASS** |
| 2 | `GET /categories` | Production | HTTP `200` | `categories` với `post_count: "0"` → `0` | **PASS** |
| 2 | `POST /categories` | Production | Theo Swagger | Chưa chạy mutation tạo danh mục mới trên Production | **BLOCKED** (giữ sạch dữ liệu Production) |
| 3 | `POST /posts` | Production | HTTP `201` | `{ message, post: { id: 7, title, slug, status: "pending", created_at } }` | **PASS** |
| 4 | `PATCH /posts/:id` | Production | HTTP `200` | `{ message, post: { id: 7, title, slug, status: "pending" } }` | **PASS** |
| 5 | `GET /users/me/posts` | Production | HTTP `200` | `{ posts: [...], total: 4, page: 1, limit: 20 }` + 4 status filters | **PASS** |

---

## C. Database Persistence Matrix

| Chức năng | Backend thật | Persistence evidence | Result |
|---|---|---|---|
| Categories (`GET`) | Có | Đọc `Backend`, `Help` ổn định từ Production | **PASS** (`GET`) |
| Create Post | Có | `POST /posts` trả `id: 7`, xuất hiện trong `GET /users/me/posts` sau khi đăng nhập lại | **PASS** |
| Edit Post | Có | `PATCH /posts/7` đổi title thành `"TV3 Prod Persistence Verified"`, tồn tại sau `logout` + `login` lại | **PASS** |
| My Posts | Có | Lấy đủ bài `id: 4, 5, 6 ("D"), 7` qua các phiên đăng nhập khác nhau | **PASS** |

---

## D. Mock / Faker Audit

- **Production runtime (`src/`)**: Không sử dụng `mock-backend/`, Faker, hay dữ liệu giả. `APP_DATA_MODE = 'production'`, `API_URL = 'https://blogbackend-weld.vercel.app/api'`.
- **`mock-backend/` & `__tests__/`**: Chỉ phục vụ unit/component test và Mock Backend integration test độc lập.

---

## E. Authentication Audit

- `POST /auth/login` → `200` (`access_token`, `refresh_token`, `user`).
- `GET /auth/me` → `200` (`id: 6`, `role: "user"`, `email_verified: true`).
- `POST /auth/refresh-token` → `200` (`access_token`, `refresh_token`).
- `POST /auth/logout` → `200`.
- Keychain tách biệt `com.appblog.session.production` và `com.appblog.session.mock`.

---

## F. Automated Test & Build Results

### Kết quả kiểm thử lịch sử (baseline trước Edit Detail API & Retry Fix)
- `npx tsc --noEmit`: **PASS** (0 lỗi)
- `npm run lint`: **PASS** (0 lỗi)
- `npx jest --watchman=false`: **PASS** (**6/6 suites, 56/56 tests**)
- `npm run mock:test`: **PASS** (**18/18 tests**)
- `git diff --check`: **PASS** (0 lỗi)
- iOS Debug Build (`xcodebuild` cho `iPhone 16 Pro`): **BUILD SUCCEEDED**

### Kết quả kiểm thử mới nhất (tại code checkpoint `9e34c8d`)
- `npx tsc --noEmit`: **PASS** (0 lỗi)
- `npm run lint`: **PASS** (0 lỗi)
- `npx jest --watchman=false`: **PASS** (**6/6 suites, 59/59 tests**)
- `npm run mock:test`: **PASS** (**18/18 tests**)
- `git diff --check`: **PASS** (0 lỗi)
- iOS Debug Build (`xcodebuild` cho `iPhone 16 Pro`): **BUILD SUCCEEDED**
- iOS Simulator Manual Acceptance: Người dùng đã xác nhận nghiệm thu **8/8 bước Module 5** trên `iPhone 16 Pro` Simulator.

---

## G. Final Verdict (tại checkpoint `9e34c8d`)

| Module | Trạng thái | Ghi chú |
|---|---|---|
| **Module 1 – Models & Adapters** | **PASS** | Khớp cả Production (`PostSummary`, `PostDetail`, `PostMutationResult`, `post_count`/`comment_count` string) và Mock Backend. |
| **Module 2 – Categories** | **PARTIAL** | `GET /categories` **PASS** trên Production & Simulator; `POST /categories` **chưa kiểm chứng mutation thật trên Production** (mới test trên Mock Backend & unit test). |
| **Module 3 – Create Post** | **PASS** | `POST /posts` (`201`) + persistence qua re-login đã kiểm chứng trên Production; UI Simulator đã nghiệm thu. |
| **Module 4 – Edit Post** | **PASS** | `GET /users/me/posts/{postId}` + `PATCH /posts/:id` (`200`) + persistence qua re-login đã kiểm chứng trên Production; UI Simulator đã nghiệm thu. |
| **Module 5 – My Posts** | **PASS** | `GET /users/me/posts` (`200`, 5 filters) + contextual retry fix + 8/8 bước UI Simulator đã nghiệm thu. |

---

## H. Cập nhật sau khi Backend bổ sung `GET /api/users/me/posts/{postId}`

- **Backend đã bổ sung**: Endpoint `GET /api/users/me/posts/{postId}` (xác thực Bearer token tác giả) trả về đầy đủ:
  `{ "post": { "id", "title", "content", "category_id", "thumbnail", "status", "reject_reason", "created_at", "updated_at" } }`.
- **So sánh trước / sau**:
  - *Trước*: `GET /api/users/me/posts` chỉ trả summary (`category_name`, không có `content`, `category_id`, `reject_reason`), và `GET /api/posts/{slug}` trả `404` cho bài `pending`/`rejected`.
  - *Sau*: `EditPostScreen` gọi `postApi.myPostDetail(id)` (`GET /api/users/me/posts/{id}`) khi mở từ `MyPostsScreen` summary, hiển thị loading/error+retry, điền đầy đủ `title`, `content` cũ, `thumbnail`, tự chọn `category_id`, hiển thị `reject_reason` nếu có, và đã bỏ ghi chú/placeholder tạm thời.
- **Kiểm chứng Production Persistence (trên bài `id: 7`)**:
  1. `GET /api/users/me/posts/7` → `200`, nhận đầy đủ `content` cũ (`"Updated content on production"`), `category_id: 1`, `reject_reason: null`.
  2. `PATCH /api/posts/7` chỉ sửa `title` (`"TV3 Title Only Updated"`) → `GET /api/users/me/posts/7` xác nhận `content` cũ được giữ nguyên.
  3. `PATCH /api/posts/7` sửa `content` nhiều đoạn → `POST /auth/logout` → `POST /auth/login` lại → `GET /api/users/me/posts/7` (`200`) xác nhận `title` mới và `content` mới vẫn tồn tại.
- **File đã sửa thêm**: `src/api/content.models.ts`, `src/api/post.api.ts`, `src/screens/EditPostScreen.tsx`, `mock-backend/routes/content.js`, `__tests__/EditPostScreen.test.tsx`, `__tests__/MyPostsScreen.test.tsx`, `__tests__/content-api.test.ts`.
- **Regression Tests & Build mới nhất**: `tsc` (0 lỗi), `eslint` (0 lỗi), `jest` (**6/6 suites, 58/58 tests**), `mock:test` (**18/18 tests**), `git diff --check` (0 lỗi), iOS Debug Build (**BUILD SUCCEEDED**, đã cài lên `iPhone 16 Pro` Simulator).

---

## I. Final Fix PR #5 — Retry theo ngữ cảnh trong `usePagedList` & `MyPostsScreen`

- **Merge `origin/main`**: Đã merge `origin/main` (`5aa843a`, sau khi PR #2 và #3 được merge) vào `fix/tv3-production-compatibility` không xung đột; giữ nguyên `APP_DATA_MODE = 'production'` và Keychain isolation (`com.appblog.session.production`).
- **Lỗi đã sửa**: Khi pull-to-refresh thất bại trong lúc `items.length > 0`, `MyPostsScreen` trước đây hiển thị nút `"Thử tải thêm"` gọi `retryMore` (`fetchPage('more')`), khiến retry bị bỏ qua khi `hasNext = false` hoặc gọi nhầm trang 2 thay vì trang 1.
- **Giải pháp**:
  - [usePagedList.ts](file:///Users/nguyentrongtruong/Documents/AppBlog/src/hooks/usePagedList.ts): theo dõi `failedMode` (`'loading' | 'refreshing' | 'more' | null`) và cung cấp `retry()` gọi `fetchPage(failedMode ?? 'loading')`.
  - [MyPostsScreen.tsx](file:///Users/nguyentrongtruong/Documents/AppBlog/src/screens/MyPostsScreen.tsx): hiển thị lỗi refresh + nút `"Thử lại"` ở `ListHeaderComponent` (retry trang 1, giữ nguyên danh sách đang có), lỗi initial load ở `ListEmptyComponent` (retry trang 1), và lỗi load-more + `"Thử tải thêm"` ở `ListFooterComponent` (retry trang kế tiếp).
  - Không ảnh hưởng `NotificationsScreen` và `AdminUsersScreen` (các màn hình khác dùng `usePagedList`).
- **Regression tests**: Bổ sung test trong [MyPostsScreen.test.tsx](file:///Users/nguyentrongtruong/Documents/AppBlog/__tests__/MyPostsScreen.test.tsx) cho trường hợp pull-to-refresh thất bại khi `hasNext = false`.
