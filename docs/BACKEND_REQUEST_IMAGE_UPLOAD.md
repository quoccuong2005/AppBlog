# Đề nghị Backend: API tải ảnh lên (cho ảnh bìa bài viết)

App mobile đổi ô "URL ảnh bìa" thành "Chọn ảnh từ máy". Production hiện không có endpoint upload: `POST /api/posts` và `PATCH /api/posts/{id}` chỉ nhận `thumbnail` là chuỗi trong JSON. App đã code sẵn theo đặc tả dưới đây. Endpoint này lên Production xong là chức năng chạy được, phía app không phải sửa gì thêm.

API bài viết giữ nguyên: app vẫn gửi `thumbnail` là một URL `https://` như hiện tại.

## Endpoint

`POST /api/uploads/image`

- **Xác thực:** `Authorization: Bearer <access token>`, bất kỳ tài khoản đã đăng nhập (user hoặc admin).
- **Body:** `multipart/form-data`, một field file tên **`image`**.
- **Loại file nhận:** `image/jpeg`, `image/png`, `image/webp`. Backend nên kiểm theo nội dung file, không chỉ dựa vào đuôi file.
- **Kích thước tối đa:** 4 MB. Vercel giới hạn body 4,5 MB; app đã nén ảnh về cạnh dài 1600px trước khi gửi.

### Thành công: `201 Created`

```json
{ "url": "https://<nơi-lưu-trữ>/covers/abc123.jpg" }
```

- `url` phải là `https://`, đọc công khai được, không hết hạn (không dùng signed URL ngắn hạn).
- App cũng đọc được `{ "data": { "url": "..." } }` nếu backend bọc response theo kiểu đó.

### Lỗi

| Mã | Khi nào | Body |
|---|---|---|
| 400 | Thiếu field `image` hoặc không phải ảnh JPG/PNG/WebP | `{ "message": "..." }` |
| 401 | Thiếu hoặc hết hạn token. App tự refresh rồi gửi lại một lần, giống các API khác | `{ "message": "..." }` |
| 413 | File lớn hơn 4 MB | `{ "message": "..." }` |
| 500 | Lỗi lưu trữ | `{ "message": "..." }` |

App hiển thị nguyên `message` cho người dùng, nên viết bằng tiếng Việt.

## Lưu ý triển khai

- Hệ thống file trên Vercel là tạm thời, **không lưu ảnh vào đĩa của server**. Nên dùng dịch vụ lưu trữ như Vercel Blob, Cloudinary hoặc S3, với khóa bí mật đặt trong biến môi trường của Vercel.
- Nên đặt tên file ngẫu nhiên, không dùng tên file gốc của người dùng.
- Ảnh tải lên nhưng không gắn vào bài nào (người dùng bỏ dở) có thể dọn định kỳ. Đây không phải yêu cầu bắt buộc.

## Cách kiểm thử khi xong

1. `curl -X POST .../api/uploads/image -H "Authorization: Bearer <token>" -F "image=@cover.jpg"` trả về `201` kèm `url`; mở `url` trên trình duyệt thấy ảnh.
2. Không có token trả về `401`. File `.txt` trả về `400`. File lớn hơn 4 MB trả về `413`.
3. Trong app: Viết bài, chọn ảnh bìa, gửi. Bài trong "Bài viết của tôi" có ảnh bìa.

## Trong lúc chưa có endpoint

Nếu endpoint trả `404` hoặc `405`, app báo "Máy chủ chưa hỗ trợ tải ảnh bìa." và **không gửi bài**, để người dùng không mất ảnh mà không biết. Người dùng vẫn có thể gỡ ảnh rồi gửi bài không có ảnh bìa.
