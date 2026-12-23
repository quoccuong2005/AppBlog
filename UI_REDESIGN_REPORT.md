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
| Tất cả | Chế độ khách | **Mở app không cần đăng nhập** (người dùng yêu cầu). Khách vào thẳng Trang chủ; đọc bài, chuyên mục, tìm kiếm, hồ sơ tác giả, bình luận (kể cả realtime). Thích, bình luận, báo cáo mở màn đăng nhập dạng sheet kèm lý do ("Đăng nhập để thích bài viết."), có nút Đóng; đăng nhập xong sheet tự đóng và quay về đúng chỗ. Tab Viết bài, Thông báo, Cá nhân hiện lời mời đăng nhập/tạo tài khoản. Đăng xuất thì ở lại app với vai trò khách. API đọc dùng `readClient()`: có phiên thì là `apiClient` (giữ `is_liked`, token refresh như cũ), không có phiên thì là `publicClient` (không gửi token). Backend Production đã cho GET `/posts`, `/posts/:slug`, `/categories`, `/posts/:id/comments` không cần token (đã kiểm tra) |
| Admin | Điều hướng | **Tài khoản admin có 4 tab** (người dùng duyệt sau bản đề xuất tham khảo Medium, Substack và hàng đợi kiểm duyệt của Reddit): **Kiểm duyệt** · Tổng quan · Người dùng · Cá nhân. Kiểm duyệt là màn đầu tiên, gom Bài viết / Báo cáo / Bình luận vào một màn với thanh chọn mục có số đang chờ; badge trên tab = bài chờ duyệt + báo cáo chờ xử lý (lấy từ `GET /admin/stats` sẵn có, tải lại khi vào tab và sau mỗi thao tác duyệt/từ chối/xử lý báo cáo). Ba màn danh sách cũ được nhúng nguyên vẹn (prop `embedded`), logic và API không đổi. Tổng quan tách "Cần xử lý" thành 2 ô bấm được, mở thẳng mục tương ứng trong Kiểm duyệt. Cá nhân thêm "Xem blog như người đọc" (route `ReaderHome` dùng lại màn Trang chủ, có nút quay lại; đăng ký thêm `Search` cho admin). Tài khoản user không đổi |
| Admin | Hoàn thiện UI | Các màn gốc của tab admin (Kiểm duyệt, Tổng quan, Người dùng) dùng tiêu đề lớn kiểu iOS giống tab Cá nhân (`Screen` không có `back` hiển thị large title, thêm prop `subtitle`). Kiểm duyệt có dòng phụ "N mục đang chờ xử lý"; nội dung nhúng cách thanh mục 8pt. Tổng quan: ô "Cần xử lý" ghi "Xử lý ngay ›" hoặc "Đã xử lý hết". Bình luận: nút hiển thị gọn "Ẩn / Hiện / Xóa", VoiceOver vẫn đọc kèm ID (`TextButton` thêm `accessibilityLabel`) |
| Tất cả | Bình luận (kiểu phẳng) | Người dùng chọn phương án A "phẳng giống Threads" từ mockup. Bỏ đường kẻ giữa các bình luận và vạch tím bên trái phần trả lời. Mỗi bình luận: avatar 34 (trả lời 26), một dòng **tên · Tác giả · thời gian** (tên co lại trước, thời gian luôn hiện), nội dung 16/22, bên dưới là "Trả lời" xám nhỏ. Sửa / Ẩn-Hiện / Báo cáo / Xóa chuyển vào menu "…" (`ActionSheet` có sẵn); quy tắc hiển thị từng thao tác giữ nguyên như trước. Trả lời lùi vào 44pt (thẳng cột chữ của bình luận cha), thụt tối đa 2 cấp (`MAX_INDENT_DEPTH` 3 → 2); từ cấp 2 trở đi nội dung mở đầu bằng **@Tên** người được trả lời. Ô nhập dạng viên thuốc có avatar người xem, đặt ngay dưới tiêu đề "Bình luận N"; nút gửi tròn (mũi tên lên) chỉ hiện khi đã có chữ, có spinner khi đang gửi; bộ đếm ký tự chỉ hiện khi vượt 90% giới hạn. Bấm Trả lời / Sửa thì ô nhập mở **ngay dưới bình luận đó** (tự focus, dòng "Đang trả lời **Tên** · Hủy"); nếu bình luận đích bị xóa trong lúc đó thì ô nhập quay về đầu. Khách thấy ô "Đăng nhập để bình luận" thay cho ô nhập. API, thứ tự gọi, `parent_id`, xác nhận Ẩn/Xóa và Socket.IO không đổi |
| User | Ô Nội dung (Viết/Sửa bài) | Người dùng yêu cầu: ô Nội dung giữ cố định chiều cao (190pt, sau đó người dùng yêu cầu tăng lên 260pt), nội dung dài thì cuộn bên trong ô với thanh cuộn dọc của iOS, không phình theo chữ nhập. PASS trên Simulator (dán 30 dòng, không gửi bài, đã xóa lại). Chế độ Xem trước vẫn cao theo nội dung |
| Tất cả | Xem trước / hiển thị nội dung | Người dùng yêu cầu: nội dung gõ hoặc dán kiểu gì cũng được làm gọn khi hiển thị. Thêm `tidyMarkdown()` chạy trước Markdown, dùng chung cho Xem trước và màn đọc bài (nên Xem trước đúng như người đọc thấy). Nội dung lưu lên server **không đổi**; bài HTML từ web editor không qua bước này. Việc làm: bỏ ký tự ẩn và khoảng trắng lạ (NBSP, zero-width); gộp nhiều dòng trống; ký hiệu • ● ▪ ◦ ➤… đầu dòng thành danh sách; `1)` `(1)` thành danh sách số; dòng kẻ `-----` `_____` `=====` `─────` thành đường phân cách (không biến dòng trên thành tiêu đề); bỏ thụt lề do dán từ Word/web (trước đây bị hiểu thành khối code), vẫn giữ thụt lề danh sách lồng nhau và trong khối ```; `##Tiêu đề` thiếu khoảng trắng vẫn thành tiêu đề (trừ dòng hashtag có nhiều `#`); `** đậm **` có khoảng trắng thừa vẫn đậm; `2024.` đầu câu không thành danh sách số; `- [ ]` / `- [x]` thành ☐ / ☑. Gạch ngang – — đầu dòng (lời thoại) giữ nguyên; dòng dán từ Excel (có Tab) giữ nguyên để thành bảng. Kiểu đọc: trích dẫn bỏ chữ nghiêng, tiêu đề có thêm khoảng cách phía trên. PASS trên Simulator (dán một đoạn "lộn xộn" mẫu, xem trước, không đăng bài, đã xóa lại). Lưu ý: bài cũ dùng thụt lề 4 dấu cách làm khối code giờ hiển thị là đoạn văn; khối code cần dùng ``` như gợi ý dưới ô nhập |
| Tất cả | JSON và ô Xem trước | Người dùng yêu cầu JSON dán vào cũng dễ đọc và Xem trước có thanh cuộn dọc. (1) JSON hợp lệ dạng object/array, dù dán một dòng dài hay thụt lề lung tung, giữa bài hay cả bài, được đổi thành khối `json` thụt lề 2 dấu cách; khối ```` ```json ```` hoặc ```` ``` ```` không tên ngôn ngữ chứa JSON cũng được thụt lề lại. JSON hỏng, link `[..](..)`, `[]`/`{}` rỗng và khối code ngôn ngữ khác để nguyên. (2) Khối `json` tô màu theo bảng màu Xcode nền sáng: khóa, chuỗi, số, true/false/null. (3) Ô Xem trước cao cố định bằng ô Soạn (260pt), nội dung dài cuộn dọc bên trong có thanh cuộn, nháy thanh cuộn một lần khi mở nếu nội dung dài hơn ô. Chỉ đổi cách hiển thị, nội dung lưu không đổi. Jest PASS (thêm 3 test JSON, 1 kiểm ô xem trước cuộn dọc). Simulator: PASS ô Xem trước cao cố định có thanh cuộn (với nội dung người dùng tự dán); **chưa xem JSON trên Simulator** vì ô đang chứa nội dung người dùng đang thử, không ghi đè |
| Tất cả | Link và cú pháp mở rộng | Người dùng báo link "mất, không bấm được" và còn nhiều kiểu chưa thử. Kiểm tra: link Markdown, URL trần, `<url>`, email, link tham chiếu, link trong bảng/trích dẫn vốn đã ra thẻ `a` và bấm mở Safari (đã bấm thử trên Simulator). Sửa thêm: (1) link không có `https://` như `www.google.com`, `abc.vn` thành link (chỉ đuôi com/net/org/vn/edu/gov/info, để `README.md`, `Socket.IO`, `Next.js` không thành link); (2) link không phải địa chỉ web đầy đủ (`/tools`, `#muc`) báo "Không mở được liên kết" thay vì lỗi im lặng; (3) thêm cú pháp giống markdown.org/GitHub/Obsidian: `==tô sáng==`, `^chỉ số trên^`, `~chỉ số dưới~`, chú thích `[^1]` (số nhỏ ¹ và mục "Chú thích" cuối bài), hộp `> [!NOTE]/[!TIP]/[!IMPORTANT]/[!WARNING]/[!CAUTION]` (nhãn tiếng Việt), mã emoji `:fire:` `:+1:`… (danh sách thông dụng). Không thêm thư viện. Chưa hỗ trợ: công thức toán `$…$`, sơ đồ Mermaid (hiện dạng khối code), `<details>`, danh sách định nghĩa. Lưu ý: copy phần *đã hiển thị* của một trang web rồi dán vào ô nhập thì iOS chỉ dán chữ, mất địa chỉ link; cần copy bản Markdown gốc. Jest PASS (thêm 6 test). Simulator: PASS link bấm được, danh sách link trong nội dung thử của người dùng đều là link, Socket.IO không còn là link |
| Tất cả | Bài kiểm thử Markdown đầy đủ | Chạy bộ "Markdown Test – AppBlog" do người dùng cung cấp (26 mục). Lỗi tìm thấy và đã sửa: (1) bài mở đầu bằng thẻ HTML trong dòng (`<u>`, `<mark>`…) bị coi là bài HTML của web nên **không xử lý Markdown nào**: giờ chỉ coi là HTML khi mở đầu bằng thẻ khối (`<p>`, `<h2>`…) hoặc không có dấu hiệu Markdown; (2) thẻ HTML trong bài Markdown hiện nguyên văn: giờ cho phép danh sách thẻ định dạng an toàn (`u mark sup sub strong em s del kbd span details summary`…, `style` chỉ nhận màu chữ/màu nền), thẻ khác như `<script>`, `<iframe>`, `<img onerror>` vẫn hiện thành chữ; (3) công thức `$…$`, `$$…$$`, `\[…\]`: tự viết bộ đổi LaTeX → ký hiệu Unicode (phân số, căn, mũ, chỉ số, chữ Hy Lạp, toán tử, \text, \sin…), chữ có chân, khối $$ căn giữa; `$100 và $200` vẫn là chữ; (4) Mermaid `flowchart/graph`: tự đọc và vẽ bằng View theo tầng từ trên xuống, có hình nút (database, tròn, quyết định), nhãn cạnh, cạnh quay lại liệt kê bên dưới, VoiceOver đọc cả sơ đồ; loại sơ đồ khác (sequence, pie, gantt) vẫn hiện như khối code; (5) `<details>` chạm để mở/thu gọn; (6) tô màu code cho JavaScript/TypeScript, SQL, Bash, Python, JSON (màu Xcode); (7) H5/H6 trước đây quá nhỏ; (8) danh sách việc dùng ☐/☑ thay cho dấu đầu dòng; (9) `\**chữ\**` hiện nguyên hai dấu *. Không thêm thư viện (người dùng không chọn thêm WebView). Jest PASS (thêm 9 test). Simulator: bản mới đã hiển thị bài kiểm thử của người dùng; chưa xem riêng từng mục công thức/Mermaid/details vì người dùng đang dán bài khác vào ô |
| Tất cả | Ảnh không tải được | Người dùng gặp màn đỏ "No suitable image URL loader found for about:///blank" (bản dev) khi bài có ảnh đường dẫn tương đối hoặc rỗng (`![a](anh.png)`, `<img src="">`): thư viện đổi thành about:///blank. Giờ chỉ tải ảnh có địa chỉ `http(s)://` hoặc `data:image`; ảnh khác hiện ô "Không hiển thị được ảnh: <chú thích>". `<img>` trong bài Markdown được phép nhưng chỉ giữ `src` hợp lệ và `alt`, bỏ `onerror`/`onload`… Jest PASS (thêm 1 test). Simulator: màn đỏ không còn sau khi tải lại |
| Tất cả | Trạng thái realtime | Bỏ dòng chữ trạng thái kết nối realtime dưới tiêu đề bình luận (người dùng yêu cầu: chỉ cần khi kiểm thử). `useCommentSocket` vẫn chạy như cũ, chỉ không hiển thị trạng thái |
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

**Bình luận kiểu phẳng (2026-12-23):** `tsc` PASS, ESLint `src` + `__tests__` PASS, `npx jest` PASS 27/27 suite, 191/191 test, `git diff --check` PASS. Test sửa theo UI mới: nút Sửa/Ẩn/Báo cáo/Xóa giờ tìm trong `ActionSheet` của từng bình luận, nút gửi tìm theo `accessibilityLabel` "Gửi bình luận", số bình luận đọc từ nhãn VoiceOver của tiêu đề "Bình luận (N)", và câu "Trả lời X" đổi thành @mention. Thêm 2 test: nút gửi chỉ hiện khi có chữ; trả lời mở một ô nhập dưới bình luận đích, Hủy thì ô nhập về đầu.
- **PASS trên Simulator** (backend Production, phiên user người dùng đã đăng nhập sẵn, không gửi gì): danh sách phẳng, dòng tên · Tác giả · thời gian không bị cắt thời gian, ô nhập viên thuốc dưới tiêu đề; bấm Trả lời mở ô nhập ngay dưới bình luận đó với "Đang trả lời **Tên** · Hủy"; dán chữ thì hiện nút gửi tròn; Hủy xóa nháp và trả ô nhập về đầu; menu "…" trên bình luận của người khác chỉ có "Báo cáo", Đóng menu được.
- **Chưa kiểm trên Simulator:** gửi, sửa, ẩn, xóa, báo cáo thật (đều là mutation Production); ô "Đăng nhập để bình luận" của khách (Simulator đang có phiên đăng nhập, chỉ kiểm bằng Jest); menu "…" trên bình luận của chính mình; @mention ở cấp trả lời thứ 2 trở đi (bài đang xem không có luồng sâu như vậy); bàn phím phần mềm che ô nhập (Simulator dùng bàn phím máy).

**Chống tạo danh mục rác (2026-12-23):** một danh mục chỉ được coi là đã tạo khi có bài trong đó được Admin duyệt (`post_count` của GET /categories chỉ đếm bài công khai).
- Home (chip), tab Chuyên mục và CategoryPicker ẩn danh mục có `post_count = 0`. Picker vẫn giữ danh mục đang chọn của bài đang sửa.
- "Tạo mới" đổi thành "Đề xuất mới": không gọi API. Tên đề xuất hiện thành chip "Mới: Tên" kèm câu "Danh mục mới chỉ hiện cho mọi người sau khi Admin duyệt bài viết này." Nếu tên trùng một danh mục đang hiện thì chọn luôn danh mục đó.
- Khi gửi bài, `categoryApi.ensure(name)` tìm tên bằng GET (kể cả danh mục rỗng đang ẩn) để dùng lại id; nếu chưa có thì POST đúng một lần. Lỗi 409 được giải quyết bằng GET. Khi đã POST nhưng chưa xác nhận được, ứng dụng báo người dùng gửi lại, và lần gửi lại tìm thấy bằng GET, không POST lần hai. Body `/posts` giữ nguyên.
- Kiểm tra: `tsc`, ESLint `src` + `__tests__` và `git diff --check` đều PASS. `npx jest` PASS 27/27 suite, 224/224 test. Test danh mục trong `CreatePostScreen.test` được viết lại theo luồng đề xuất. Có thêm test `ensure`/`isListedCategory` trong `content-api.test` và test ẩn chip ở `feed-screens.test`.
- **PASS trên Simulator** (Production, chỉ xem, không gửi bài): Home chỉ còn Backend, Help, Trí tuệ nhân tạo (AI, D, Dasjdsagh, Study bị ẩn). Tab Chuyên mục hiện "3 chuyên mục, 7 bài viết". Picker ở Viết bài chỉ có 3 danh mục đó, và "Đề xuất mới" mở ô nhập kèm câu giải thích.
- **Chưa kiểm trên Simulator:** gửi bài kèm danh mục đề xuất (là mutation Production).
- **Giới hạn phía backend (không thuộc phạm vi app):** app chỉ ẩn danh mục rỗng. Backend vẫn cho mọi user gọi thẳng POST /categories, và dòng danh mục vẫn được tạo khi gửi bài (dù bị ẩn tới khi bài được duyệt). Muốn chặn triệt để thì nhóm backend cần chỉ cho Admin tạo danh mục, hoặc thêm trạng thái duyệt cho danh mục. Các danh mục rác đang có trong DB cần Admin dọn.

**Theme đơn sắc và tiêu đề bình luận (2026-12-23, người dùng yêu cầu):**
- Bỏ màu tím. `accent` đổi thành `#1C1C1E`, `accentDark` thành `#000000`. Các nền tím nhạt (`lavender`, `lilac`, `highlight`) đổi sang xám iOS. Lớp phủ trên ảnh và màu trên nền hero dùng đen/trắng trung tính. Hiệu ứng like burst dùng màu đỏ của tim.
- Giữ nguyên: màu dữ liệu của donut (bảng màu phân loại đã kiểm định) và màu cú pháp code (bảng màu Xcode), vì đây không phải màu theme.
- Link trong bài vẫn có gạch chân nên không phụ thuộc vào màu để nhận ra.
- Tiêu đề "Bình luận" không còn hiện số. Nhãn VoiceOver vẫn đọc "Bình luận (N)". Số trên toolbar dưới cùng của PostDetail giữ nguyên.
- `tsc`, ESLint và Jest (27/27 suite, 224/224 test) đều PASS. Đã xem PostDetail trên Simulator.
- Phân cấp khi đơn sắc, không dựa vào màu:
  - Tiêu đề là chữ đen đậm và to; tiêu đề bài trong feed tăng lên bold 700.
  - Nội dung là chữ đen thường.
  - Nhãn danh mục phía trên tiêu đề (feed, PostDetail) đổi sang xám semibold, để đọc thành nhãn chứ không thành tiêu đề thứ hai.
  - Thông tin phụ (tác giả, thời gian, lượt xem) là chữ xám nhỏ.
  - Chữ bấm được (TextButton, "Mới nhất") là chữ đen semibold kèm icon.
  - Nút chính nền đen chữ trắng, nút phụ nền xám.
  - Mục đang chọn đảo màu (nền đen chữ trắng) hoặc có gạch chân đen.
  - Link trong bài có gạch chân.

## 8. Remaining issues

**Chưa kiểm thử với hướng A, không tuyên bố PASS:**
- Màn Auth (Login, Register, Forgot, VerifyOTP, ResetPassword): phiên đăng nhập còn hiệu lực nên chưa đăng xuất để xem.
- Search, AuthorProfile, LikedPosts, MyPosts, EditProfile, ChangePassword, EditPost: chưa xem trên Simulator.
- Admin Users, Reports, Comments, ActionSheet, ReasonSheet: chưa xem.
- Menu sắp xếp `ActionSheetIOS` và hiệu ứng like burst: chưa thao tác trên Simulator, vì bấm Thích là mutation Production.
- Tải ảnh bìa lên máy chủ và gửi bài kèm ảnh: chưa kiểm được vì Production chưa có `POST /api/uploads/image`. Chỉ có Jest kiểm bằng mock.
- Markdown: chưa thao tác vuốt ngang khối code và bảng trên Simulator (công cụ QA không kéo được trong màn này); chưa xem một bài Markdown thật ở PostDetail vì phải đăng bài lên Production.
- Markdown: bàn phím iOS có thể tự đổi `--` thành gạch dài và `'` thành nháy cong khi gõ tay, làm hỏng dòng phân cách bảng `|---|`. Dán thì không bị. Chưa xử lý.
- Cần hỏi nhóm Web: bài viết trên web lưu dạng HTML hay Markdown, để hai bên hiển thị giống nhau.
- Dynamic Type và Reduce Motion ở hướng A: chưa kiểm lại trên Simulator.
- Các kích thước iPhone khác và chế độ landscape: chưa kiểm.

**Đã biết:**
- Khi QA màn Viết bài, Simulator có hiện toast "Open debugger to view warnings" (bản dev). Nội dung cảnh báo không có trong log Metro nên chưa xác định nguồn.
- Simulator hiển thị `[?]` thay cho một số emoji trong dữ liệu bình luận. Đây là glyph của Simulator, không phải lỗi code app.
- `theme.type` vẫn song song với `text` trong `tokens.ts` (do ràng buộc vòng import).
- Có thể là lỗi có từ trước: chọn avatar trong `ProfileScreens.tsx` dùng `/^image\/(jpeg|png|webp)$/i`, nên có thể từ chối ảnh `image/jpg` của iOS. Chưa sửa vì nằm ngoài phạm vi.
- `HomeScreen.tsx` và `BlogCover` là dead code có từ trước, chưa xóa theo nguyên tắc "không xóa chức năng hiện có".

**Thay đổi route có chủ đích (người dùng yêu cầu):** với role admin, route `Main` và các màn của người dùng không còn được đăng ký; `Admin` đổi từ stack sang bottom tabs 4 tab (`AdminTabParams`: `AdminModeration`, `AdminDashboard`, `AdminUsers`, `AdminProfile`); thêm route gốc `ReaderHome`; với khách, `Auth` là màn modal trong cùng stack với `Main` thay vì thay thế toàn bộ app; phân quyền phía backend không đổi.

**Ràng buộc đã giữ:** không đổi business logic, API contract hiện có (luồng ảnh bìa chỉ *thêm* một endpoint upload theo yêu cầu, body `/posts` giữ nguyên), auth/token refresh, Socket.IO, route hay phân quyền, pagination, data-fetching; không dùng mock data; không xóa chức năng; không nâng cấp dependency; không commit hay push.

## 9. Files changed

- 43 file đã theo dõi bị sửa: +3409 / −1821 dòng so với `22e5b3a`, tính cả đợt Editorial Violet.
- File mới: `src/design/` (15 file), `src/components/admin/CategoryDonut.tsx`, `src/components/CoverPicker.tsx`, `src/components/PostContent.tsx`, `src/components/SignOutButton.tsx`, `src/navigation/tabOptions.tsx`, `src/screens/admin/AdminModerationScreen.tsx`, `src/screens/admin/moderationTypes.ts`, `src/api/upload.api.ts`, `__tests__/postContent.test.tsx`, `docs/BACKEND_REQUEST_IMAGE_UPLOAD.md`, `__tests__/CategoryDonut.test.tsx`, `src/components/home/HomeFeedParts.tsx`, `src/navigation/TabIcon.tsx`, `__tests__/designSystem.test.tsx`, `UI_REDESIGN_REPORT.md`.
- **Không được commit:** `.agents/`, `.claude/`, `skills-lock.json`, mọi ảnh chụp màn hình.

**Ghi chú môi trường:** emoji (🔥, 👏) hiển thị thành ô "?" trên Simulator iOS 26.3, kể cả trong ô nhập gốc của iOS, nên đây là lỗi của Simulator, không phải code app. Cần kiểm tra lại trên máy thật.

## 10. Đợt Threads-style (nhánh `feature/tv3-ui-threads`)

Làm theo mockup đã duyệt trên canvas, dựa trên bản đơn sắc. Chỉ đổi giao diện; không đổi API, route, phân quyền hay luồng dữ liệu.

**Đã đổi:**
- Dòng bài (`HomePostCard`, dùng ở Trang chủ, Chuyên mục, Tìm kiếm, Bài đã thích): ảnh đại diện bên trái; dòng "tác giả › chuyên mục · thời gian"; tiêu đề đậm; đoạn trích 2 dòng; ảnh bìa rộng hết dòng; nút Bình luận. Các dòng nối nhau, ngăn bằng một đường mảnh.
- Đoạn trích: API trả về đầu nội dung dạng Markdown hoặc HTML thô. Hàm mới `plainExcerpt` bỏ khối code, công thức, thẻ HTML, đích liên kết, dấu nhấn và dấu tiêu đề.
- Thích ngay trên feed: chỉ hiện khi API danh sách có gửi dữ liệu thích (trường mới `like_known` trong `parseFeedPost`). Hiện `GET /posts` **không** gửi `likes_count` hay `is_liked`, nên trên Production nút tim bị ẩn ở feed. Lý do: `POST /posts/:id/like` là bật/tắt, đoán sai trạng thái sẽ bỏ thích ngoài ý muốn. Khi có dữ liệu: cập nhật ngay, chỉ một request mỗi lúc, hoàn tác và báo lỗi khi máy chủ lỗi; khách được mời đăng nhập. VoiceOver dùng custom action "Thích / Xem bình luận" trên dòng bài.
- Trang chủ: tiêu đề "AppBlog" gọn kèm nút tìm; danh mục là các chip tròn, chip chọn tô đen; chip sắp xếp nằm cuối cùng hàng. Bài ghim nằm đầu danh sách dạng dòng thường, ghi "Đã ghim". Bỏ dòng chào và banner ghim riêng.
- Thanh tab: tab "Viết bài" là ô "+" xám, ô tô đen khi đang mở; VoiceOver vẫn đọc "Viết bài". Route `Create` giữ nguyên.
- Chi tiết bài: tác giả (ảnh, tên) lên trên tiêu đề; dòng phụ "thời gian · chuyên mục · lượt xem"; tiêu đề 26pt, đậm 800.
- Cá nhân: tên lớn bên trái, ảnh đại diện bên phải; nút "Sửa hồ sơ" chuyển từ menu vào khối thông tin.
- Thông báo: dòng chưa đọc có nền xám kéo hết chiều ngang; skeleton dạng dòng phẳng.
- Admin: dòng duyệt bài dùng bố cục giống feed. Nút "Duyệt bài" và "Duyệt lại" tô đen; "Từ chối", "Ẩn bài", "Hiện lại" là nút viền; "Xoá" là nút viền với biểu tượng đỏ. Bộ lọc trạng thái và các `FilterChips` (Bài của tôi, Báo cáo) thành chip tròn. Số đếm trên tab Kiểm duyệt đổi sang đen/xám.

**Kiểm thử:**
- `tsc` sạch; ESLint `src` và `__tests__` sạch; Prettier sạch trên các file nguồn đã sửa; Jest **229/229 PASS**.
- Test mới:
  - thích từ feed: cập nhật ngay, đúng 1 request, hoàn tác khi lỗi;
  - khách bấm thích trên feed: hiện màn đăng nhập, không gửi request;
  - feed ẩn nút thích khi API không gửi dữ liệu thích;
  - `plainExcerpt`.
- Simulator (iPhone 16 Pro, iOS 26.3, Light), đọc dữ liệu Production, không mutation:
  - đã xem Trang chủ, Chi tiết bài, Cá nhân và thanh tab;
  - màn Thông báo mới thấy trạng thái đang tải.

**Chưa kiểm, không tuyên bố PASS:**
- Admin trên Simulator: không có phiên admin, và không gõ mật khẩu thay người dùng.
- Bấm thích trên feed với dữ liệu thật: là mutation Production, và hiện bị ẩn vì API không có dữ liệu.
- Màn Thông báo khi đã tải xong.
- Dynamic Type cỡ lớn, Reduce Motion.
- Build iOS lại: đợt này chỉ đổi JS, không đổi native.

### 10b. Các màn còn lại theo canvas

- **Đăng nhập, Đăng ký, OTP, Quên/Đặt lại mật khẩu, lời mời khách đăng nhập:**
  - Nền trắng, tiêu đề lớn bên trái, ô nhập xám có nhãn bên trong, nút chính màu đen.
  - OTP hiện 6 ô số; vẫn là một ô nhập thật, nên tự điền mã từ tin nhắn và dán vẫn được.
  - Đăng ký có thêm link "Đã có tài khoản? Đăng nhập", dẫn về màn Đăng nhập sẵn có.
  - Chưa làm tấm "Để sau" trượt lên trên feed như mockup, vì phải đổi luồng điều hướng.
- **Viết bài, Sửa bài:**
  - Thanh trên cùng có Hủy / tiêu đề / nút Đăng (hoặc Lưu) màu đen.
  - Cột ảnh đại diện; tiêu đề và nội dung không viền; chuyên mục dạng chip.
  - Ảnh bìa: khi chưa có ảnh là một nút nhỏ; khi có ảnh thì xem trước 16:9.
  - Sửa bài: bài bị từ chối hiện ô đỏ ghi lý do.
- **Bài của tôi:** trạng thái là chấm màu kèm chữ; nút "Chỉnh sửa" dạng viền. **Bài đã thích** đổi tiêu đề thành "Đã thích".
- **Chuyên mục, Bài theo chuyên mục:** dòng có ô chữ cái đầu và số bài; sắp xếp dạng chip.
- **Tìm kiếm:** nút "Hủy"; khi chưa gõ, hiện chip chuyên mục.
- **Hồ sơ tác giả:** tên bên trái, ảnh đại diện bên phải.
- **Cá nhân:** nền trắng; nút "Sửa hồ sơ" dạng viền; các nhóm mục phẳng; giữ mục "Blog" cho admin.
- **Sửa hồ sơ:** thanh Hủy / Xong.
- **Đổi mật khẩu:** các ô nhập trong một khối trắng.
- **Thông báo:** "Đọc tất cả" là nút chữ; mỗi dòng là tiêu đề kèm nội dung.
- **Bình luận:** dòng phẳng, ô nhập "Viết bình luận…".
- **Admin:**
  - Báo cáo: chấm trạng thái, thẻ trích bài bị báo cáo, nút "Xử lý báo cáo".
  - Bình luận: có ảnh đại diện và dòng "Trong bài: …".
  - Tổng quan: dải 3 số liệu, mục "Cần xử lý", biểu đồ tròn.
  - Người dùng: nhãn vai trò, chấm trạng thái, nút Khóa/Mở khóa dạng viền. Nút này vẫn có ở tài khoản quản trị như app cũ.

**Kiểm thử:**
- `tsc`, ESLint, Prettier sạch; Jest **229/229 PASS**.
- Test chỉ sửa theo chữ hiển thị đã đổi, không bỏ bước kiểm tra hành vi nào.
- Simulator: đã xem màn Viết bài và Thông báo.

**Chưa kiểm trên Simulator, không tuyên bố PASS:**
- Lý do: người dùng đang soạn nháp trên máy, và không có phiên admin.
- Các màn: Đăng nhập, Đăng ký, OTP, Quên/Đặt lại mật khẩu, Sửa bài, Bài của tôi, Đã thích, Chuyên mục, Bài theo chuyên mục, Tìm kiếm, Hồ sơ tác giả, Sửa hồ sơ, Đổi mật khẩu, toàn bộ màn Admin.

### 10c. Chi tiết bài viết sát mockup

- **Thanh trên cùng:** nút Quay lại; ở giữa "Bài viết" kèm số lượt xem; bên phải nút ⋯.
  - Người đọc: ⋯ mở menu iOS có "Báo cáo bài viết". Màn báo cáo chỉ mở sau khi menu đã đóng.
  - Admin: ⋯ mở menu quản trị; cuối menu có thêm "Báo cáo bài viết".
- **Đầu bài:** ảnh đại diện 40, tên tác giả, dòng "thời gian · chuyên mục" màu xám. Chuyên mục vẫn bấm được để mở danh sách bài.
- **Thích / Bình luận:** nằm ngay dưới nội dung, chỉ hiện số. Bỏ thanh cố định ở đáy.
- **Ô bình luận ghim ở đáy:** dạng viên thuốc "Viết bình luận…".
  - Bấm "Trả lời" thì ô đổi thành "Trả lời X…" và tự focus.
  - Khách thấy "Đăng nhập để bình luận"; bài bị khóa bình luận thì thấy dòng thông báo khóa.
  - Ô tự nâng lên trên bàn phím.
  - Danh sách và ô nhập dùng chung một trạng thái (hook mới `useCommentThread`). `CommentSection` giữ nguyên cách dùng cũ.
- **Trả lời bình luận:** chỉ thụt lề một bậc như Threads; trả lời sâu hơn bắt đầu bằng "@tên". Ảnh đại diện 32 cho bình luận gốc, 24 cho trả lời.

**Kiểm thử:**
- Jest **231/231 PASS**. Test mới cho ô ghim đáy: chỉ có một ô nhập; Trả lời đổi chữ gợi ý; gửi đúng `parentId`; khách thấy nút đăng nhập.
- Simulator, chế độ khách, chỉ đọc: đã xem thanh trên, đầu bài, hàng Thích/Bình luận, danh sách bình luận và ô ghim đáy.
- Chưa thử khi đã đăng nhập: gõ bình luận, bàn phím, menu ⋯.
