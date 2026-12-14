# Dev.Log Mobile

Ứng dụng React Native CLI và TypeScript cho hệ thống blog Dev.Log. Bản này triển khai phần việc của thành viên 1 và khung điều hướng để tích hợp các phần còn lại.

## Chạy trên Android

Từ thư mục dự án, mở máy ảo Android hoặc kết nối điện thoại rồi chạy:

```powershell
npm.cmd ci
npm.cmd start
```

Mở một terminal khác trong cùng thư mục:

```powershell
npm.cmd run android
```

## Chạy trên iOS

Trên macOS có Xcode và Ruby/Bundler, chạy từ thư mục dự án:

```sh
npm ci
bundle install
(cd ios && bundle exec pod install)
npm start
```

Trong terminal khác, chạy `npm run ios`.

## Luồng thành viên 1

- Đăng ký, xác thực OTP 6 số, gửi lại OTP, đăng nhập và đăng xuất. Màn quên mật khẩu gửi email. Người dùng có thể dán liên kết hoặc mã từ email vào màn đặt lại mật khẩu.
- Phiên lưu bằng Keychain/Keystore. Axios dùng chung yêu cầu refresh khi nhiều API cùng trả `401`, lưu token mới và gửi lại yêu cầu một lần.
- Cá nhân có thông tin tài khoản, sửa tên, giới thiệu, URL ảnh và đổi mật khẩu. Thông báo hỗ trợ tải thêm, kéo làm mới và đánh dấu đã đọc.
- Tài khoản `admin` có thêm mục **Bảng quản trị** trong tab Cá nhân, với 5 số liệu hệ thống và danh sách người dùng hỗ trợ tìm kiếm, khóa và mở khóa.

## Tích hợp module và kiểm thử

- `src/navigation/types.ts` và `src/navigation/RootNavigator.tsx` định nghĩa luồng và 5 tab. Tab Trang chủ, Chuyên mục và Viết bài đã có điểm nối cho thành viên 2 và 3.
- `src/navigation/AdminNavigator.tsx` là điểm nối các màn quản trị trong nhóm. Axios dùng chung nằm ở `src/api/client.ts` và cấu hình máy chủ ở `src/api/config.ts`.
- [Swagger API](https://blogbackend-weld.vercel.app/api-docs/) và [bản web Dev.Log](https://blog-lac-six-10.vercel.app/).
- Dùng tài khoản đã xác thực email để thử hồ sơ và thông báo. Dùng tài khoản được backend cấp quyền `admin` để thử thống kê và quản lý người dùng.
- Chạy `npm test`, `npm run lint` và `npx tsc --noEmit` để kiểm tra trong môi trường phát triển.
