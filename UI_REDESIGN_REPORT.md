# UI/UX Redesign Report — Hướng A "Gọn như iOS"

Nhánh: `feature/tv3-ui-editorial-violet` (từ `22e5b3a`). Phạm vi: toàn bộ màn hình user và admin (TV1, TV2, TV3). Nền tảng nghiệm thu: iOS (Simulator iPhone 16 Pro), chỉ Light Mode.

Báo cáo chỉ ghi PASS cho những gì đã thực sự kiểm thử. Các mục chưa kiểm thử nằm ở mục 8.

> Lịch sử: bản đầu tiên ("Editorial Violet": serif Georgia, hero nền mực, chip pill, card viền) bị từ chối vì "còn thô, đặc mùi AI". Nhóm đã xem 6 hướng mockup (A–F) và chọn **hướng A**: tối giản, đặt nội dung lên trước, dành cho người đọc blog không cần giao diện nhiều màu. Báo cáo này mô tả hướng A đã được triển khai.

---

## 1. Design Direction

- **Màu**
  - Nền trắng `#FFFFFF`. Các màn kiểu cài đặt (Cá nhân, Bảng quản trị) dùng nền iOS grouped `#F2F2F7`.
  - Chữ ink `#1C1C1E`, chữ phụ `#6C6C70`, separator hairline `#D1D1D6`.
  - Tím `#5B3BD6` chỉ là màu tint: link, icon, tab đang chọn, kicker chuyên mục.
  - Không gradient, không bóng đổ, không khối nền màu đậm.
- **Typography:** chỉ dùng system font (San Francisco), không serif.
  - Large title 34/41 bold, headline 22/28, title 17/22 semibold, body 17/24.
  - Nội dung bài đọc 17/27.
  - Bộ đếm ký tự dùng chữ số tabular.
- **Bố cục:** theo kiểu app iOS gốc.
  - Toolbar 44pt, rồi large title.
  - Danh sách là các hàng phẳng ngăn bằng hairline, không dùng card.
  - Màn cài đặt dùng inset-grouped.
  - Tab bar chuẩn: icon kèm nhãn.
- **Trợ năng**
  - Vùng chạm tối thiểu 44pt.
  - Trạng thái luôn có icon hoặc chữ, không chỉ dựa vào màu.
  - Hỗ trợ Dynamic Type và Reduce Motion.

## 2. Design System

Nguồn style duy nhất là `src/design/tokens.ts` (`ev`, `space`, `radius`, `text`, `motion`, `elevation`) cùng `src/theme.ts` (`colors`, `type`).

| Nhóm | Thay đổi ở hướng A |
|---|---|
| `colors` | Thêm `grouped #F2F2F7`. `lavender` và `violetWash` chuyển gần như trung tính (`#F0EFF5`, `#F7F7F9`). `hero` chỉ giữ để tương thích |
| `text` / `type` | Bỏ serif. `largeTitle` 34/41, `reading` 17/27. `mono` của bộ đếm chuyển sang system font với chữ số tabular |
| `elevation.card` | Không còn bóng |
| `FilterChips`, `CategoryPicker` | Ô bo 8: nền xám khi chưa chọn, nền ink chữ trắng khi đã chọn. Không dùng pill |
| `SegmentedTabs` | Segmented control kiểu iOS: nền `#EEEEF0`, ô đang chọn màu trắng có viền hairline |
| `SearchBar` | Ô tìm kiếm xám kiểu iOS, bo 10, không viền |
| `StatusBadge` | Bo 6, chữ semibold |
| `Screen` | Thêm prop `grouped` cho nền `#F2F2F7` |

## 3. Screens redesigned

| Nhóm | Màn hình | Thay đổi chính |
|---|---|---|
| Navigation | Tab bar | Icon thường kèm nhãn. Tab Viết bài dùng `plus-square`. Màu active là accent, inactive là muted. Viền trên hairline |
| Home | HomeFeed | Toolbar với nút tìm kiếm, large title "Trang chủ" và lời chào. Chuyên mục là tab chữ có gạch chân trượt. Mục "Bài viết" có menu sắp xếp ▾ mở bằng `ActionSheetIOS`. Mỗi bài là một hàng: kicker chuyên mục, tiêu đề, meta (tác giả, thời gian, ♡, 💬), thumbnail 76pt bên phải. Bài ghim hiển thị thành hàng riêng. Bỏ "bài nổi bật" nền mực |
| | BrowseCategories, CategoryPosts, Search | Hàng iOS gồm tên, mô tả, số bài và chevron. CategoryPosts dùng segmented sort |
| | PostDetail | Top bar hairline, kicker chuyên mục, tiêu đề 28/34, byline có avatar, cover tràn viền 16:9, nội dung 17/27. Toolbar dưới gồm: Thích (tim, "N Thích"), Bình luận (cuộn tới phần bình luận), Báo cáo. **Nội dung hiển thị Markdown** (xem mục 4) |
| | Comments | Giữ cấu trúc cũ; nền tím được trung tính hóa, bộ đếm dùng system font |
| User | Profile | Nền grouped. Thẻ danh tính trắng. Nhóm "Nội dung của bạn" (chỉ tài khoản user), nhóm "Tài khoản". Nút "Đăng xuất" đỏ đặt riêng |
| | Notifications | Hàng phẳng có icon tròn theo loại và chấm chưa đọc; bỏ card nền tím |
| | Auth (Login, Register…) | Trang trắng, bỏ ảnh cover. Brand và tagline, tiêu đề large title |
| Post management | Create/Edit, MyPosts | Chip danh mục theo hướng A. MyPosts hiển thị hàng phẳng. **Ảnh bìa: bỏ ô nhập URL, thay bằng chọn ảnh từ máy** (`CoverPicker`, xem mục 4). Ô nội dung có nút **Soạn / Xem trước** và dòng nhắc cú pháp Markdown |
| Admin | Điều hướng | **Tài khoản admin có 4 tab** (người dùng duyệt sau bản đề xuất tham khảo Medium, Substack và hàng đợi kiểm duyệt của Reddit): **Kiểm duyệt** · Tổng quan · Người dùng · Cá nhân. Kiểm duyệt là màn đầu tiên, gom Bài viết / Báo cáo / Bình luận vào một màn với thanh chọn mục có số đang chờ; badge trên tab = bài chờ duyệt + báo cáo chờ xử lý (lấy từ `GET /admin/stats` sẵn có, tải lại khi vào tab và sau mỗi thao tác duyệt/từ chối/xử lý báo cáo). Ba màn danh sách cũ được nhúng nguyên vẹn (prop `embedded`), logic và API không đổi. Tổng quan tách "Cần xử lý" thành 2 ô bấm được, mở thẳng mục tương ứng trong Kiểm duyệt. Cá nhân thêm "Xem blog như người đọc" (route `ReaderHome` dùng lại màn Trang chủ, có nút quay lại; đăng ký thêm `Search` cho admin). Tài khoản user không đổi |
| Admin | Hoàn thiện UI | Các màn gốc của tab admin (Kiểm duyệt, Tổng quan, Người dùng) dùng tiêu đề lớn kiểu iOS giống tab Cá nhân (`Screen` không có `back` hiển thị large title, thêm prop `subtitle`). Kiểm duyệt có dòng phụ "N mục đang chờ xử lý"; nội dung nhúng cách thanh mục 8pt. Tổng quan: ô "Cần xử lý" ghi "Xử lý ngay ›" hoặc "Đã xử lý hết". Bình luận: nút hiển thị gọn "Ẩn / Hiện / Xóa", VoiceOver vẫn đọc kèm ID (`TextButton` thêm `accessibilityLabel`) |
| | Dashboard | Nền grouped. Hàng số tổng quan gồm Người dùng, Bài viết, Bình luận, Chờ duyệt (amber khi > 0) và Báo cáo. **Donut "Bài viết theo chuyên mục"** (dữ liệu `post_count` từ GET /categories): chạm một chuyên mục để ẩn/hiện và vòng tròn chia lại có animation; chạm một cung để giữa vòng hiện tên, số bài và %. Nhóm "Quản lý" giữ nguyên |
| | PostApproval, Users, Reports, Comments | Card chuyển thành hàng phẳng ngăn bằng hairline. Nút hành động bo 10 thay vì pill |

## 4. Components

- **Viết lại trong đợt này:** `HomeFeedParts` (`HomeHeader`, `HomeCategoryChips`, `HomeSectionBar`, `HomePostCard`), `PinnedBanner`, `PostImage`, `PageHeader`, `TabIcon`, `MenuRow`/`MenuGroup`, `AuthFrame`.
- **Mới:** `Burst` trong `src/design/Motion.tsx` (hiệu ứng khi Thích); `src/components/admin/CategoryDonut.tsx` (donut, `donutSlices`).
- **Dependency mới (người dùng đã duyệt):** `markdown-it@15.2.0` (JS thuần, có sẵn type, pin chính xác) và `react-native-svg@15.16.2` (pin chính xác), đã chạy `pod install` và build lại iOS. `package.json`, `package-lock.json` và `ios/Podfile.lock` thay đổi theo.
- **Ảnh bìa tải từ máy (người dùng yêu cầu, chọn "Chỉ tải từ máy"):**
  - `src/components/CoverPicker.tsx` mở thư viện ảnh bằng `react-native-image-picker` (dependency có sẵn), chỉ nhận JPG/PNG/WebP dưới 4 MB. iOS trả về `image/jpg`, code chuẩn hóa thành `image/jpeg`.
  - `src/api/upload.api.ts` gửi multipart (field `image`) tới `POST /api/uploads/image` và nhận `{ url }`.
  - `PostForm` tải ảnh lên khi bấm gửi, rồi gửi URL nhận được vào `thumbnail`. Body JSON của `/posts` không đổi. Ảnh đã tải được dùng lại khi gửi lại, không tải lần hai. Ảnh bìa URL cũ của bài vẫn hiển thị và được giữ nếu không đổi. "Gỡ ảnh" gửi `thumbnail: null` như trước.
  - **Backend chưa có endpoint này.** Yêu cầu gửi nhóm Backend nằm ở `docs/BACKEND_REQUEST_IMAGE_UPLOAD.md`. Khi máy chủ trả 404/405, app báo "Máy chủ chưa hỗ trợ tải ảnh bìa." và không gửi bài.
- **Markdown trong bài viết (người dùng duyệt mockup, giữ nút Soạn / Xem trước):**
  - `src/utils/postFormat.ts`: `toHtml` coi nội dung là HTML chỉ khi mở đầu bằng thẻ thật hoặc có thẻ đóng của khối (`isHtmlContent`), nên bài từ web editor giữ nguyên. Còn lại render bằng `markdown-it` (`html: false`, `linkify`, `breaks`): HTML gõ tay bị escape, link `javascript:` bị chặn, xuống dòng đơn vẫn giữ như trước. `tabsToTables` đổi các dòng ngăn bằng Tab (dán từ Excel/Sheets) thành bảng, trừ trong khối code.
  - Sửa hai lỗi mất chữ có từ trước: `List<String>`, `a<b và c>d` từng bị hiểu thành thẻ HTML.
  - `src/components/PostContent.tsx` (dùng chung cho PostDetail và phần Xem trước): khối code có nhãn ngôn ngữ, giữ thụt lề, vuốt ngang khi dòng dài, nền xám tràn viền. Bảng dựng theo cột để các cột thẳng hàng, cột số căn phải theo `--:`, vuốt ngang khi rộng; VoiceOver đọc bảng theo từng hàng.
  - Trên iOS, `react-native-render-html` bỏ qua style mặc định của `strong`/`em`/`pre` (chữ đậm, nghiêng không hiện, khối code dồn một dòng; bài HTML có `<b>` cũng bị). Đã khai báo rõ trong `tagsStyles` và thêm test.
  - `Field` có thêm prop `labelAccessory` để đặt nút Soạn / Xem trước cạnh nhãn.
  - API không đổi: nội dung gửi lên vẫn là đúng chữ người dùng gõ.
- **Nút Đăng xuất dùng chung:** `src/components/SignOutButton.tsx` (hỏi xác nhận như cũ), dùng ở tab Cá nhân (cả user và admin). Cấu hình tab bar dùng chung tách ra `src/navigation/tabOptions.tsx`.
- **Gỡ khỏi Home:** `FeaturedPostCard`. Dữ liệu vẫn đầy đủ, bài nổi bật trở thành hàng bình thường trong danh sách.

## 5. Animations

Tất cả dùng RN `Animated` với native driver (chỉ animate transform và opacity). Không thêm thư viện.

| Hiệu ứng | Nơi dùng | Khi bật Reduce Motion |
|---|---|---|
| Like burst: vòng và 8 chấm, 520ms | Nút Thích ở PostDetail, chỉ khi chuyển chưa thích → đã thích | Tắt |
| `Pop` trái tim | Nút Thích | Tắt |
| Gạch chân trượt (spring translateX + scaleX), tab tự cuộn vào khung | Tab chuyên mục ở Home | Nhảy tức thì |
| Ảnh fade-in khi tải xong | `PostImage` (thumbnail, cover) | Hiện ngay |
| Icon tab nảy (spring 0.86 → 1) | Tab bar | Tắt |
| Donut chia lại (tween độ dài cung 520ms, ease-out) và cung được chọn dày lên, các cung khác mờ đi | Bảng quản trị | Nhảy thẳng tới bố cục mới |
| Skeleton → nội dung, `FadeIn` + stagger | Danh sách, bài viết | Tĩnh, hiện ngay |
| Pull-to-refresh tint accent | Các danh sách | Theo hệ thống |

Large-title thu gọn khi cuộn: đã đề xuất nhưng **chưa triển khai**.

## 6. Before/after

Ảnh chụp trên Simulator được lưu ngoài repo và **không commit**, vì có tên và email tài khoản thật. Mockup các hướng A–F nằm trong artifact thiết kế đã gửi.

## 7. Test results

Kết quả chạy ngày 2026-12-22, sau tất cả thay đổi của hướng A và sau khi fast-forward lên `origin/main` (`0b322a1`, không xung đột):

| Kiểm tra | Kết quả |
|---|---|
| `npx tsc --noEmit` | PASS, 0 lỗi |
| `npx eslint src` | PASS, 0 lỗi |
| `npx jest` | PASS, 27/27 suite, 188/188 test (`App.test` và `feed-screens.test` sửa theo luồng admin mới; thêm `__tests__/CategoryDonut.test.tsx`, `__tests__/postContent.test.tsx`; test ảnh bìa trong `CreatePostScreen.test` và `EditPostScreen.test` viết lại cho luồng chọn ảnh) |
| `git diff --check` | PASS |
| Prettier | PASS với các file đã sửa. Một số file `src/api`/`src/hooks` vốn không đạt Prettier từ `HEAD` và không bị đụng tới |
| `npm run mock:test` | Chưa chạy lại sau hướng A (lần trước PASS 32/32). Hướng A không đổi API |
| iOS build | PASS: build lại sau khi thêm `react-native-svg` (`npm run ios`, iPhone 16 Pro) |

Test chỉnh do UI thay đổi có chủ đích: `App.test` kiểm "Chờ duyệt" thay cho "Tổng người dùng", vì nhãn hiển thị đã rút gọn. Nhãn VoiceOver vẫn là "Tổng người dùng: N". Toolbar PostDetail hiển thị "N Thích" nên khớp `feed-screens.test` mà không cần sửa.

**QA trực quan trên Simulator** (backend Production, chỉ đọc, không gửi mutation, đã đăng nhập sẵn tài khoản admin):
- **PASS:** Donut ở Bảng quản trị: hiển thị dữ liệu thật, ẩn chuyên mục thì vòng chia lại (đã chụp được khung hình giữa animation), chạm cung thì hiện đúng chuyên mục. Home, PostDetail (kể cả toolbar), Comments + composer (chỉ xem), Profile, Notifications, Admin Dashboard, PostApproval (chỉ xem), Chuyên mục → CategoryPosts, Create post (phần trên).
- **PASS:** Admin (phiên đăng nhập sẵn): mở app vào tab bar 6 tab, nhãn hiển thị đủ không bị cắt; cả 6 tab mở đúng màn, không có nút quay lại. Cá nhân → Sửa hồ sơ mở và quay lại được. Duyệt bài → mở bài (chỉ xem) → quay lại về danh sách. Chưa bấm Đăng xuất để giữ phiên QA.
- **PASS:** Markdown ở Create post → Xem trước (dán nội dung mẫu, không gửi bài): tiêu đề, đậm, nghiêng, code trong câu, danh sách, khối code `js` nhiều dòng giữ thụt lề, bảng Markdown (cột số căn phải), bảng dán bằng Tab, `List<String>` và `a<b` hiện đúng chữ. Chuyển Soạn ↔ Xem trước giữ nguyên nội dung. PostDetail với bài thật dạng chữ thường vẫn hiển thị như cũ.
- **PASS:** Ảnh bìa ở Create post: chạm "Chọn ảnh bìa" mở thư viện ảnh iOS, chọn ảnh thì hiện preview kèm "Đổi ảnh" và "Gỡ ảnh"; "Gỡ ảnh" đưa về trạng thái trống. Không bấm gửi.
- **Đã sửa trong lúc QA:**
  - Tab chuyên mục ngắn ("AI", "D") có vùng chạm dưới 44pt, nay đã có `minWidth: 44`.
  - Nền toolbar PostDetail không phủ tới vùng home indicator.
  - Notifications và các danh sách admin vẫn còn card.
  - Chữ đậm/nghiêng và xuống dòng trong khối code không hiện trên iOS (xem mục 4).
  - Ảnh JPG chọn trên iOS bị báo sai định dạng vì picker trả `image/jpg`.
  - Chạm vào cung donut chọn nhầm cung: các vòng dashed có chung vùng chạm. Đã sửa bằng cách tính cung theo góc chạm.

## 8. Remaining issues

**Chưa kiểm thử với hướng A, không tuyên bố PASS:**
- Màn Auth (Login, Register, Forgot, VerifyOTP, ResetPassword): phiên đăng nhập còn hiệu lực nên chưa đăng xuất để xem.
- Search, AuthorProfile, LikedPosts, MyPosts, EditProfile, ChangePassword, EditPost: chưa xem trên Simulator.
- Admin Users, Reports, Comments, ActionSheet, ReasonSheet: chưa xem.
- Phần dưới form Create (CategoryPicker, nút gửi): công cụ QA không cuộn được, chỉ kiểm bằng code, tsc và Jest.
- Menu sắp xếp `ActionSheetIOS` và hiệu ứng like burst: chưa thao tác trên Simulator, vì bấm Thích là mutation Production.
- Tải ảnh bìa lên máy chủ và gửi bài kèm ảnh: chưa kiểm được vì Production chưa có `POST /api/uploads/image`. Chỉ có Jest kiểm bằng mock.
- Markdown: chưa thao tác vuốt ngang khối code và bảng trên Simulator (công cụ QA không kéo được trong màn này); chưa xem một bài Markdown thật ở PostDetail vì phải đăng bài lên Production.
- Markdown: bàn phím iOS có thể tự đổi `--` thành gạch dài và `'` thành nháy cong khi gõ tay, làm hỏng dòng phân cách bảng `|---|`. Dán thì không bị. Chưa xử lý.
- Cần hỏi nhóm Web: bài viết trên web lưu dạng HTML hay Markdown, để hai bên hiển thị giống nhau.
- Dynamic Type và Reduce Motion ở hướng A: chưa kiểm lại trên Simulator.
- Các kích thước iPhone khác và chế độ landscape: chưa kiểm.

**Đã biết:**
- Simulator hiển thị `[?]` thay cho một số emoji trong dữ liệu bình luận. Đây là glyph của Simulator, không phải lỗi code app.
- `theme.type` vẫn song song với `text` trong `tokens.ts` (do ràng buộc vòng import).
- Có thể là lỗi có từ trước: chọn avatar trong `ProfileScreens.tsx` dùng `/^image\/(jpeg|png|webp)$/i`, nên có thể từ chối ảnh `image/jpg` của iOS. Chưa sửa vì nằm ngoài phạm vi.
- `HomeScreen.tsx` và `BlogCover` là dead code có từ trước, chưa xóa theo nguyên tắc "không xóa chức năng hiện có".

**Thay đổi route có chủ đích (người dùng yêu cầu):** với role admin, route `Main` và các màn của người dùng không còn được đăng ký; `Admin` đổi từ stack sang bottom tabs 4 tab (`AdminTabParams`: `AdminModeration`, `AdminDashboard`, `AdminUsers`, `AdminProfile`); thêm route gốc `ReaderHome`; phân quyền phía backend không đổi.

**Ràng buộc đã giữ:** không đổi business logic, API contract hiện có (luồng ảnh bìa chỉ *thêm* một endpoint upload theo yêu cầu, body `/posts` giữ nguyên), auth/token refresh, Socket.IO, route hay phân quyền, pagination, data-fetching; không dùng mock data; không xóa chức năng; không nâng cấp dependency; không commit hay push.

## 9. Files changed

- 43 file đã theo dõi bị sửa: +3409 / −1821 dòng so với `22e5b3a`, tính cả đợt Editorial Violet.
- File mới: `src/design/` (15 file), `src/components/admin/CategoryDonut.tsx`, `src/components/CoverPicker.tsx`, `src/components/PostContent.tsx`, `src/components/SignOutButton.tsx`, `src/navigation/tabOptions.tsx`, `src/screens/admin/AdminModerationScreen.tsx`, `src/screens/admin/moderationTypes.ts`, `src/api/upload.api.ts`, `__tests__/postContent.test.tsx`, `docs/BACKEND_REQUEST_IMAGE_UPLOAD.md`, `__tests__/CategoryDonut.test.tsx`, `src/components/home/HomeFeedParts.tsx`, `src/navigation/TabIcon.tsx`, `__tests__/designSystem.test.tsx`, `UI_REDESIGN_REPORT.md`.
- **Không được commit:** `.agents/`, `.claude/`, `skills-lock.json`, mọi ảnh chụp màn hình.

**Ghi chú môi trường:** emoji (🔥, 👏) hiển thị thành ô "?" trên Simulator iOS 26.3, kể cả trong ô nhập gốc của iOS, nên đây là lỗi của Simulator, không phải code app. Cần kiểm tra lại trên máy thật.
