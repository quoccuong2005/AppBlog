# TV3 demo script

Prepare a regular user and admin on separate devices or Simulators. Use only approved test posts/comments and record their IDs. Confirm both sessions, API availability, network toggle, and production data mode before starting. Never display credentials or tokens.

1. **RBAC:** Regular user opens Profile; admin opens Dashboard. Show that admin routes appear only for admin.
2. **Post:** User creates a category and selects it, creates a post, sees Pending in My Posts. Admin approves it. User refreshes My Posts, opens public PostDetail, and checks the approval notification. If testing 409, use an approved duplicate category name and select the existing category.
3. **Comments:** User comments; second device sees the update after Socket.IO join. Reply to a root comment, show the reply label and cancel control. Reply-to-reply is currently blocked pending Backend permission proof; do not present it as working. Check notification only if Backend produced one.
4. **Moderation:** User reports a test item. Admin reviews reason, chooses dismiss/hide/delete on approved test records, enters a note, and verifies Dashboard counts. User checks result notification if Backend produced one.
5. **Recovery:** Turn the network off and back on; refresh or refocus the post to demonstrate REST synchronization. Show Liked Posts and return after an Unlike to check refresh.

Record each endpoint's status and visible UI result without personal data. Keep a fallback prepared for unavailable Production data: run the mock integration suite and explain its separate evidence status.

## Module 9 acceptance checklist (pending test accounts/data)

Use user and admin test sessions plus IDs explicitly approved for mutations. On the currently running iPhone 16 Pro Simulator the app is in Production mode and the signed-in home feed is visible.

1. From Profile open **Bài viết đã thích**. Confirm loading, empty/error/retry if available, pull-to-refresh, page loading, and opening PostDetail. Unlike the approved test post, return and confirm it disappears; Like again and confirm it returns. Switch test accounts and confirm no previous user's rows appear. Record redacted GET statuses and visible counts.
2. On an approved test post create a root comment and a reply, then inspect `parent_id`, GET tree, label and cancel behavior. Ask Backend Developer about reply-to-reply before attempting a deeper write. Confirm locked post controls, edit/delete tree and report rights on test records.
3. With two Mobile clients, verify join/leave, new/update/delete/show events, draft and edit preservation, room isolation, background/foreground, offline/reconnect REST recovery, and no repeated GET loop. After an authorized admin moderation action, record whether a Socket.IO event arrives; record REST-only fallback honestly if it does not.
4. With admin test session, inspect all four report filters and page 2 for populated reports/comments, then perform only approved test-record actions. Confirm note, current-filter refresh, deletion confirmation, dashboard and role guard. Record the response and visible status without names, emails or tokens.
5. Check Backend-generated notifications for approval/rejection, reply and report outcome. Record recipient, reference, duplicate count and navigation. Do not count a Mobile-rendered notification list as proof that Backend generated a particular event.

Stop after collecting the user's manual acceptance result. Do not commit, push, open or merge a PR before that checkpoint.

## Final acceptance additions (2026-12-22)

1. **Comment count:** open post 9 and confirm the heading reads „Bình luận (8)“ (7 roots plus 1 reply, per the read-only GET). Confirm the reply shows „Trả lời {tác giả}“ and has no Reply button.
2. **Liked Posts:** from Profile, open Bài viết đã thích, then open a post, Unlike, wait for the heart to change and go back. The post should disappear. Like it again and confirm it returns.
3. **Account switch:** sign out, sign in with the second test account, and check that Liked Posts shows only that account's rows.
4. Run the network, realtime, admin and notification steps from the Module 9 checklist above, using only approved test records.

## d20f099 additions (2026-12-22, approved test data only)

1. **Nested replies:** on a test post, reply to a reply twice. Show each label „Trả lời {author}“ and that indentation stops at level 3.
2. **Own hide:** as the comment author, tap Ẩn → confirm → the comment disappears. Point out that only the admin can show it again.
3. **Admin show:** Admin → Quản lý bình luận → Hiện bình luận #id. On a second device with the post open, the comment reappears (`show_comment`).
4. **Category:** Viết bài → create a new test category → it is selected with „Đã tạo và chọn danh mục“, and the draft stays intact.

## Final notes (2026-12-22)

- Production QA data from acceptance was removed. For a live demo, create fresh test data with the test accounts and remove it afterwards (see `TV3_PRODUCTION_CLEANUP_LOG.md` for the order: hide public post, delete posts, delete comments leaves-first, then the empty category).
- **Admin reports:** point out the Vietnamese status on each card („Chờ xử lý“, „Đã xử lý“, „Đã bỏ qua“).
- **Rejected post:** open it from My Posts → Sửa to show „Lý do từ chối: …“ (the list card has no reason because the list endpoint does not return it).
- Demo on the iOS Simulator only.
