# TV3 – Module 7: Implementation & Verification Report

Branch: `feature/tv3-socket-realtime` (từ `feature/tv3-comments-rest` @ `b28e41b`, PR #10)  
Mode mặc định: `APP_DATA_MODE = 'production'` (`SOCKET_URL = 'https://blogbackend-weld.vercel.app'`).

## 1. Source Files Thay Đổi / Tạo Mới
- `src/api/config.ts`: Thêm `MOCK_SOCKET_URL`, `PRODUCTION_SOCKET_URL`, `SOCKET_URL` tách biệt theo `APP_DATA_MODE`.
- `src/socket/socket.models.ts`: Strict TypeScript types (`ClientToServerEvents`, `ServerToClientEvents`, `SocketStatus`) và runtime parsers (`normalizeEntityId`, `parseNewCommentEvent`, `parseUpdateCommentEvent`, `parseCommentIdEvent`).
- `src/socket/socket.client.ts`: Singleton ref-counted Socket.IO client (`acquireCommentSocket`, `releaseCommentSocket`), `transports: ['websocket']`, `autoConnect: false`, auto-reconnect có backoff (`1s → 15s`, tối đa 8 lần).
- `src/hooks/useCommentSocket.ts`: Quản lý room lifecycle theo `postId`, `NavigationContext` focus/blur, `AppState` background/foreground, room session guard (`sessionRef`) chống stale callback, cleanup listener bằng exact handler references. Sau mỗi phiên join mới (gồm lần đầu, blur → focus và reconnect), gọi REST sync một lần; `joined` guard chặn connect event lặp.
- `src/hooks/useComments.ts`: Giữ 1 nguồn state bình luận duy nhất; bổ sung `syncFromRealtime`, `handleNewComment`, `handleUpdateComment`, `handleDeleteComment`, `handleShowComment` với cơ chế event coalescing (`dirty` flag) kết hợp `mutationLock`, `AbortController`, `generation`, `dedupeComments`.
- `src/components/comments/CommentSection.tsx`: Hiển thị trạng thái kết nối realtime nhỏ gọn (`Đang kết nối realtime...`, `Đã kết nối realtime`, `Đang kết nối lại...`, `Realtime tạm thời không khả dụng — vẫn có thể sử dụng bình luận.`), không khóa REST, không làm mất draft/reply/edit.
- `mock-backend/socket.js`, `mock-backend/app.js`, `mock-backend/server.js`, `mock-backend/routes/comments.js`: Mock Socket.IO server phát `new_comment`, `update_comment`, `delete_comment`, `show_comment` theo room `post:${id}` chỉ khi REST mutation thành công.
- Tests: `__tests__/socket.models.test.ts`, `__tests__/useCommentSocket.test.tsx`, `__tests__/CommentSection.realtime.test.tsx`, `mock-backend/tests/socket.node-test.js`.

## 2. Kết Quả Kiểm Thử (Phase 9)
- `npx tsc --noEmit`: **PASS** (exit 0)
- `npm run lint`: **PASS** (exit 0)
- `npx jest --watchman=false --runInBand`: **PASS** (17/17 suites, 109/109 tests — tăng từ baseline 98/98)
- `npm run mock:test`: **PASS** (21/21 tests — tăng từ baseline 20/20, gồm test 2 clients cùng room & khác room)
- `git diff --check`: **PASS** (exit 0)
- `xcodebuild` iOS Debug Build (`iPhone 16 Pro`, signed): **BUILD SUCCEEDED** (đã cài và mở trên Simulator).

Các regression tests bổ sung kiểm tra REST GET sau lần join đầu và sau blur → focus; event focus/connect lặp không tạo thêm join, GET hoặc listener. Khi GET ban đầu còn chạy, dirty flag gộp tín hiệu sync thành một lần refresh sau GET, giữ nguyên cơ chế xử lý mutation/realtime event.

## 3. Nghiệm Thu Production & Giới Hạn
- **Kết quả nghiệm thu trên Mobile (iPhone 16 Pro Simulator)**:
  - Mobile nhận comment realtime từ Web thành công.
  - Mobile gửi comment thành công và Backend lưu dữ liệu (client Socket.IO độc lập kết nối Production cũng ghi nhận `new_comment` `id: 12, 13, 14, 15` từ Backend).
  - Người dùng xác nhận **6/6 kiểm tra bổ sung trên Mobile** đạt yêu cầu.
- **Giới hạn đã ghi nhận (ngoài phạm vi TV3 Mobile)**:
  - Web phải reload mới thấy comment được tạo từ Mobile. Nguyên nhân chiều Mobile → Web chưa được xác minh (không sửa Web hoặc Backend vì ngoài phạm vi TV3 Mobile).
  - **Không** tuyên bố realtime hai chiều Web–Mobile đã PASS; chỉ xác nhận luồng nhận realtime & REST sync trên **TV3 Mobile** đã đạt nghiệm thu.

## Final status note (Module 9 audit)

Module 7's Mobile realtime and REST synchronization acceptance remains valid as described above. Production admin moderation event emission and Web refresh behavior remain separate unverified/out-of-scope points in the Module 9 matrix.
