# TV3 Simulator acceptance on Production (2026-12-22)

- **Branch:** `feature/tv3-final-integration`
- **Backend:** Production, contract d20f099
- **Device:** iPhone 16 Pro Simulator (iOS 26.3), Debug build with Metro, Node 24.22.3
- **Scope:** iOS only

## How it was run

The real app UI was driven from macOS through the Accessibility API: read the element tree, tap, type (paste), swipe and take screenshots. Every case below was done in the app, not only in automated tests.

A second client (a Node script outside the app) was used to:

- listen on the Socket.IO room of the test post;
- act as the second account (admin) through REST;
- read Production state for evidence.

The script never printed tokens or passwords. Its credentials file was deleted at the end.

| Account | Role | Used for |
|---|---|---|
| User (YoungTruong, id 6) | user | Author of test post 7 and of the QA posts |
| Admin (Nguyen Quoc Cuong, id 4) | admin | Second client and Admin screens |

**Data safety.** Only QA records were created or changed (see "Test data left on Production"). The only other people's data touched was read-only (post 10 for the permission check).

## Defects found and fixed during acceptance (TV3)

| # | Defect | Cause | Fix | Regression test | Re-verified on Simulator |
|---|---|---|---|---|---|
| 1 | A validation error („Vui lòng nhập nội dung bài viết.“) stayed visible after the user filled the field. | `PostForm` cleared the error only on the next submit. | Editing any field or picking a category clears the previous error, unless a submit is in flight. | `CreatePostScreen.test.tsx`: "a validation error clears once the user edits the field" | Yes: the error is shown, then cleared after typing |
| 2 | After background → foreground, the socket kept failing to connect (it happened right after a host network change), so the screen showed „Đang kết nối lại...“ for over 50 s and never fetched the missed comment. | The REST resync only ran after a successful connect. | One REST sync per outage on `connect_error`; it resets after a successful join. | `useCommentSocket.test.tsx`: "falls back to one REST sync while the socket cannot connect" | Background/foreground then synced comment 34 at once (9→10) |

## Test cases

Status meanings:

- **PASS:** seen on Mobile against Production.
- **PARTIAL:** part of the case could not be run.
- **OBS:** an observation about another team's area.

### A. Create and edit posts

| ID | Steps | Expected | Actual | Evidence | Status |
|---|---|---|---|---|---|
| U15 validation | Viết bài → enter a title → Gửi with empty content | Inline error; title kept | „Vui lòng nhập nội dung bài viết.“; title kept | screenshot `a2-validation` | PASS |
| U16 | Tạo mới → „TV3 QA 2212“ → Lưu danh mục | Created, selected, list updated, draft kept | „Đã tạo và chọn danh mục "TV3 QA 2212".“, „Đang chọn: TV3 QA 2212“, title and content kept. GET /categories has id 8 | `a4-created`, GET /categories | PASS |
| U17 | Select „Help“ → Tạo mới with the same name → Lưu | 409 handled; existing one selected | „Danh mục "TV3 QA 2212" đã có sẵn và đã được chọn.“, selection back on TV3 QA 2212, still exactly one id 8 | `a5-duplicate`, GET /categories | PASS |
| U15 create | Gửi bài chờ duyệt | Pending post; My Posts opens | „Chờ duyệt“, category TV3 QA 2212 (post 11) | `a6-submitted` | PASS |
| U15 edit | Chỉnh sửa → new title → Lưu thay đổi | Title updated; „Cập nhật“ date | „TV3 QA 2212 bai kiem thu da sua“, Cập nhật 22/12/2026 | `a7-edited` | PASS |
| My Posts filters | Tất cả, Chờ duyệt, Đã duyệt, Bị từ chối, Đã ẩn | Right posts per status; empty state | Pending 3 / approved 3; rejected and hidden empty before moderation. After moderation: rejected = post 12, hidden = post 13, approved includes post 11 | dumps, `a9-rejected` | PASS |
| Draft kept | Validation error, category creation, 409 | Title, content and cover never lost | Kept in every case | dumps | PASS |

### B. Comments (REST)

| ID | Steps | Expected | Actual | Evidence | Status |
|---|---|---|---|---|---|
| U03 | Open post 7 | List and header count | „Bình luận (0)“ → counts updated after each change | dumps | PASS |
| U22 | Count after nested replies | Roots + replies at every level | „Bình luận (5)“ for 1 root + 4 nested; later 6–10 matched Production | dumps, GET tree | PASS |
| U05 | Send root „QA goc 1“ | Appears; `parent_id` null | Comment 20, `parent_id=None` | GET /posts/7/comments | PASS |
| U06/U09 | Reply to the root, to that reply, then levels 3 and 4 | Each level sends its direct parent | 21→20, 22→21, 23→22, 24→23; label „Trả lời YoungTruong“; level 4 keeps the level-3 indent | `b2-tree`, GET tree | PASS |
| Cancel Reply | Trả lời → Hủy → send | Sent as a root | „Đang trả lời“ disappears; comment 25 `parent_id=None` | GET | PASS |
| U07 edit | Sửa on 25 → new text → Gửi | Content updated | „QA goc 2 da sua“, `updated_at` changed | GET | PASS |
| U08 delete | Xóa on 25 → confirm | Confirm dialog, removed, count drops | „Xóa bình luận? Thao tác này không thể hoàn tác.“, 9→8, gone from GET | `b4-delete-confirm` | PASS |
| U11 own hide | Ẩn on own 28 → confirm | Confirm text names admin-only show; hidden | Confirm shown; 8→7; `is_hidden=true`; `delete_comment {id:28}` received by the second client | `b5-hide-confirm`, /admin/comments, watcher log | PASS |
| U11 post owner | As post 7 owner, Ẩn on admin's 27 | Hidden | 7→6; `is_hidden=true`; `delete_comment {id:27}` | same | PASS |
| U11 other user | User opens post 10 (another author, others' comments) | No Ẩn, Sửa or Xóa | Only „Trả lời“ ×3 and „Báo cáo“ ×3 | dump | PASS |
| U10 report | Báo cáo on admin comment 26 → reason → Gửi | Sheet, success, report saved | „Đã gửi báo cáo / Cảm ơn bạn đã báo cáo bình luận.“; report 3 pending, reporter YoungTruong | `b7-report-sent`, /admin/reports | PASS |
| U13 locked | Admin locks post 7 → user opens it | Badge, notice, no composer, no Reply, comments readable | „Khoá bình luận“ badge, „Bình luận đã bị khóa cho bài viết này.“, 0 Reply, list readable. Unlocked afterwards | `b8-locked`, GET post | PASS (see OBS 1) |

### C. Socket.IO realtime

| ID | Steps | Expected | Actual | Evidence | Status |
|---|---|---|---|---|---|
| Join | Open post 7 | „Đã kết nối realtime“ | Shown | dump | PASS |
| New from 2nd client | Admin POSTs a root and a reply | Appears without refresh, no duplicate | Comments 26 and 27 appeared live (6→7→8) | watcher `new_comment` 26/27 | PASS |
| Update / delete | Admin PATCH then DELETE on 30 | Text changes live, then removed | „QA tam xoa 2 sua“ live; 9→8 | watcher `update_comment`, `delete_comment {id:30}` | PASS |
| Hide / show | Hide 27 and 28; admin Hiện 27 | delete_comment / show_comment | Both observed; GET shows 27 again after Hiện | watcher | PASS |
| No duplicate | Own comments plus the echo of the event | One item per comment | Counts always matched Production | dumps vs GET | PASS |
| Draft kept | Type a draft, admin comments meanwhile | Draft survives the REST sync | „QA ban nhap dang go“ kept while 31 arrived | dump | PASS |
| Background/foreground | Settings app → admin comments → return | Rejoin + REST sync | Before the fix: stuck reconnecting. After the fix and reload: comment 34 appears, 9→10 | dumps | PASS (after fix) |
| Network loss | Wi‑Fi off ~55 s | Error/retry, reconnect | Not reproducible: the Mac still reached Production with Wi‑Fi off; `pf` needs admin rights | curl 200 with Wi‑Fi off | PARTIAL |
| Moderation without events | Admin DELETE /admin/comments/35 while post 7 is open | No event; refresh syncs | Watcher: nothing; screen kept 35 until pull-to-refresh (8→7) | watcher, dumps | PASS |

### D. Liked Posts

| ID | Steps | Expected | Actual | Evidence | Status |
|---|---|---|---|---|---|
| Open | Cá nhân → Bài viết đã thích | List | „Backend“ | `d1-liked` | PASS |
| Like | Open post 10 → Thích → back to the list | New like on top | „Bỏ thích“; list = [Trí tuệ nhân tạo (AI), Backend] | `d3-liked-after-like` | PASS |
| Unlike | Open from the list → Bỏ thích → Back | Removed on return | List = [Backend] | dump | PASS |
| Refresh | Pull down | Reloads without error | OK | dump | PASS |
| Isolation | Sign in as admin → Bài viết đã thích | Only the admin's likes | [Jojo] only | `d4-admin-liked` | PASS |
| Pagination | — | Second page after 10 | Not reachable: 5 approved posts on Production | — | PARTIAL |
| Error state | — | Error + retry | Needs real offline (see C) | — | PARTIAL |

### E. Admin

| ID | Steps | Expected | Actual | Evidence | Status |
|---|---|---|---|---|---|
| Access | Profile of a regular user | No admin entry | User profile has no „Bảng quản trị“ | dump | PASS |
| Report filters | Chờ xử lý / Đã xử lý / Đã bỏ qua / Tất cả | Right status sets | 5 pending / #9 resolved / #12 dismissed / all 7 | dumps | PASS |
| Dismiss + note | Report 3 → note → Bỏ qua | Dismissed, note saved | `dismissed`, admin_note „QA ghi chu admin: bo qua“ | /admin/reports | PASS |
| Hide comment | Report 4 → Ẩn bình luận → Xác nhận | Resolved, comment hidden, no event | Resolved; 31 `is_hidden=true`; watcher silent | same + watcher | PASS |
| Delete comment | Report 5 → Xóa bình luận → Xác nhận | Comment deleted, no event | 33 deleted; watcher silent | same | PASS (see OBS 2) |
| Hide post | Report 6 (post 13) → Ẩn bài viết | Post hidden | Post 13 `hidden` | /admin/posts | PASS |
| Delete post | Report 7 (post 14) → Xóa bài viết | Post deleted | Post 14 gone; „Không có báo cáo“ empty state | same | PASS |
| Comment-only actions | Open a comment report | Only comment actions | Bỏ qua / Ẩn bình luận / Xóa bình luận | `e2` | PASS |
| Admin comments list | Open, scroll to the end | 20 + page 2, no duplicates | 23 unique, stopped | dumps | PASS |
| Filter by post | post_id 7 | Only post 7 (incl. hidden) | 11 items with Ẩn/Hiện state | dump | PASS |
| Ẩn/Hiện | Hiện #27, then Ẩn #27 (confirm) | Toggle + events | `show_comment` then `delete_comment` | watcher | PASS |
| Delete | Xóa #34 → confirm | Removed, no event | Removed; watcher silent | GET + watcher | PASS |
| Filter change during mutation | — | Old filter not reloaded | Timing cannot be forced by hand; covered by `AdminModerationScreens.test.tsx` | test | PASS (test) |
| Approve/reject posts (TV2 screen, used for data) | Approve 11/13/14, reject 12 | Status changes | As expected | /admin/posts | PASS |

### F. Notifications

| ID | Steps | Expected | Actual | Evidence | Status |
|---|---|---|---|---|---|
| I03 root | Admin root on post 7 | Post owner gets 1 | id 23, `new_comment`, ref 26 | /notifications | PASS |
| I03 dedupe | Admin reply to 24 (post owner = parent author) | Exactly 1 | id 24, ref 27 | same | PASS |
| I03 parent author | User replies to admin's 26 | Admin gets 1; user (actor and post owner) none | admin id 25 ref 28; user none | same | PASS |
| Actor excluded | User's own 6 comments | No self notification | none | same | PASS |
| A04 | Dismiss / hide / delete reports | Reporter gets one each, also on dismiss | ids 35/36/37 (ref 3/4/5); admin as reporter got 38/39 for posts | same | PASS |
| I02 | Approve ×3, reject ×1 | One each; reason on reject | ids 31–34; reject text has „Lý do: Nội dung quá ngắn“ | same | PASS |
| Mobile display | Thông báo as user | All types listed; unread count | 13 unread; texts as above | `f2-user-notifications` | PASS |
| Navigation | Tap `post_approved` / `new_comment` | Opens the post / marks as read | Approved → opens post 11. `new_comment` only marked read (7→6) — TV1 limitation | `f3-open-approved` | PASS / TV1 dependency |

## Observations and dependencies (not TV3 code)

1. **Backend read lag.** Opening post 7 right after PATCH lock-comments still showed it unlocked. A re-open a few seconds later was correct. Expected eventual consistency; report to Backend if it matters.
2. **Backend.** A report resolved with `delete_comment` disappears from /admin/reports (likely cascade on the comment). Its history is lost, although the reporter was notified.
3. **Backend / infrastructure.** Production Socket.IO drops idle connections every few minutes (`ping timeout`, `transport close`). Clients reconnect, and the app now also REST-syncs.
4. **Backend (corrected at final review).** The list endpoints `GET /users/me/posts` and `/admin/posts?status=rejected` do not include `reject_reason`, so the My Posts card cannot show it. The detail endpoint `GET /users/me/posts/:id` **does** return it (verified on post 12: „Nội dung quá ngắn“). Edit Post loads that detail and shows „Lý do từ chối: …“ (covered by `EditPostScreen` unit tests). The Edit screen for a rejected post was **not opened in the Simulator** during this run, so that UI display has no Simulator evidence and is not counted as PASS. The reason also reaches the user through the `post_rejected` notification (I02, observed).
5. **TV1.** `new_comment` and `report_resolved` notifications cannot open their target (unchanged; reported).
6. **Cosmetic (TV3, fixed at final review).** Admin report cards showed the raw status („pending“). They now show „Chờ xử lý“, „Đã xử lý“, „Đã bỏ qua“ (regression test „report cards show the status in Vietnamese“). Verified by unit test and the iOS build; not re-observed in the Simulator after cleanup (the admin session had ended).
7. **Tooling.** iOS asked „Allow Paste“ for programmatic pastes after the re-login; accepted in the Simulator.

## Test data on Production — cleaned up after acceptance

Evidence was saved first, then the QA data was removed through the public API with the
two test accounts (no database access). Full log:
[TV3_PRODUCTION_CLEANUP_LOG.md](TV3_PRODUCTION_CLEANUP_LOG.md).

- Post 11 (publicly visible) was hidden first, then posts 11, 12, 13 were deleted (post 14 was already deleted).
- QA comments 20–24, 26, 27, 28, 31, 32 on post 7 were deleted; post 7 now has 0 comments.
- Category „TV3 QA 2212“ (id 8) was deleted after confirming it held only those three QA posts.
- QA reports 3, 4, 6 were removed by the Backend together with their targets; there is no report-delete endpoint. Reports 1 and 2 (another user's) are untouched.
- The admin's unsent draft existed only in memory; it ended with the admin session, and the form is empty.
- **Remaining:** notifications created by the run stay in the two test accounts' inboxes (no delete endpoint). Post 7 is kept as the TV3 test post.

## Final automated checks (Node 24.22.3, after final review)

| Command | Result |
|---|---|
| `npx tsc --noEmit` | exit 0 |
| `npm run lint` | exit 0 |
| `npx jest --watchman=false --runInBand` | 24 suites, **157/157** |
| `npm run mock:test` | **32/32** |
| `git diff --check` | clean (untracked new files also checked for trailing whitespace) |
| iOS Debug build + launch on iPhone 16 Pro | exit 0, app relaunched signed in, Home loaded from Production |

Screenshots stayed in the session scratchpad. They show account names and are not committed.
