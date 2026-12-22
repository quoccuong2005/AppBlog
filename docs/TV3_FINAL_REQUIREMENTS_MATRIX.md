# TV3 final requirements matrix

Source: Module 9 assignment attached by the user on 2026-12-17. `Ke_hoach_Blog_React_Native_da_cap_nhat.md` was not found in the repository. PASS means a relevant automated check and/or direct Production evidence exists; PARTIAL and BLOCKED identify missing evidence or Backend constraints. Manual acceptance counts are user reports.

| ID | Requirement | Source | API / event | Automated evidence | Production evidence | Status | Remaining work |
|---|---|---|---|---|---|---|---|
| U01 | Join/leave post room | `useCommentSocket.ts` | join_post, leave_post | socket tests | Module 7 acceptance | PASS | — |
| U02 | Receive new comment | `useCommentSocket.ts` | new_comment | socket tests | Module 7 acceptance | PASS | — |
| U03 | REST sync after send/reconnect | `useComments.ts` | GET comments | hook tests | Module 7 acceptance | PASS | — |
| U04 | Comment pagination | `useComments.ts` | GET comments | comment tests | Module 6 acceptance; 2026-12-22 read-only GET post 9 with `limit=2` pages 1–4 (2,2,2,1 roots, `total=7`, no `limit` echoed) | PASS | — |
| U05 | Nested replies at existing levels | `CommentItem.tsx` | GET comments | comment tests | Module 6 acceptance | PASS | — |
| U06 | Reply directly to a reply | `CommentItem.tsx` (Reply at every depth, indent capped at 3) | POST comments `parent_id` = direct parent (d20f099) | `CommentItem.test.tsx`, `CommentSection.test.tsx`, mock tests | **Mobile Production 2026-12-22 (Simulator):** chain 20→21→22→23→24 created from the UI, Production GET shows each `parent_id`; level 4 keeps the level-3 indent | PASS | — |
| U07 | Keyboard avoidance and composer | `CommentComposer.tsx` | POST comments | component tests | Module 6 acceptance | PASS | Small device review |
| U08 | Reply name and cancel; replied-to author on reply | `CommentComposer.tsx`, `CommentItem.tsx` | — | component tests; `CommentItem.test.tsx` (label „Trả lời {tác giả}“) | Module 6 acceptance (composer); label pending Simulator check | PASS | Visual check of new reply label |
| U09 | Correct parent_id | `useComments.ts`, `CommentSection.tsx` | POST comments | hook tests | **Mobile Production:** every level sends the direct parent; cancel Reply → new comment 25 has `parent_id=null`; reply to admin comment 26 → 28 `parent_id=26` | PASS | — |
| U10 | Own edit/delete | `CommentItem.tsx` | PATCH/DELETE comments | component/mock tests | Module 6 acceptance | PASS | — |
| U11 | Own hide/show | `CommentItem.tsx`, `AdminCommentsScreen.tsx` (Ẩn/Hiện) | PATCH comments/:id/hide | component/hook/admin tests | **Mobile Production:** author hid own 28; post owner hid admin's 27; unrelated user sees no Ẩn on post 10; admin Hiện/Ẩn on 27 from Quản lý bình luận (`show_comment`/`delete_comment` observed) | PASS | — |
| U12 | Report comment | `CommentSection.tsx` | POST comments/report | component/mock tests | Module 6 acceptance | PASS | — |
| U13 | Comment lock read-only | `CommentSection.tsx` | GET/POST comments | component/mock tests | Module 6 acceptance | PASS | — |
| U14 | Create/Edit post native | `CreatePostScreen.tsx`, `EditPostScreen.tsx` | POST/PATCH posts | screen/mock tests | Earlier TV3 acceptance | PASS | — |
| U15 | Title/content/cover/category | Create/Edit screens | POST/PATCH posts | screen/mock tests | Earlier TV3 acceptance | PASS | — |
| U16 | Create and select category | `category.api.ts`, `CategoryPicker.tsx` | POST/GET categories | `CreatePostScreen.test.tsx`, `content-api.test.ts` | **Mobile Production:** created „TV3 QA 2212“ (id 8) → „Đã tạo và chọn danh mục…“, list updated, draft kept; Home feed shows the chip | PASS | — |
| U17 | Category 409 duplicate | `CategoryPicker.tsx` | POST categories | screen/mock tests | **Mobile Production:** same name while „Help“ was selected → „Danh mục … đã có sẵn và đã được chọn.“, still one category (id 8) | PASS | — |
| U18 | My Posts statuses/reason | `MyPostsScreen.tsx` | GET users/me/posts | screen/mock tests | Earlier TV3 acceptance; Simulator 2026-12-22: status filters | PASS (statuses) | Reason: list endpoint has no `reject_reason`; detail `/users/me/posts/:id` has it and Edit Post shows it (unit test). Not observed in Simulator — not counted |
| U19 | Navigate to My Posts after create | `CreatePostScreen.tsx` | — | screen tests | Earlier TV3 acceptance | PASS | — |
| U20 | Approved post public detail | `MyPostsScreen.tsx` | GET posts | screen tests | Earlier TV3 acceptance | PASS | — |
| U21 | Liked Posts list | `LikedPostsScreen.tsx`, `likedPost.api.ts` | GET users/me/liked-posts | API, screen, page tests | **Mobile Production:** open from Cá nhân, Like → top of list (liked_at desc), Unlike → Back removes it, refresh OK, admin account shows only its own like | PARTIAL | Paging (>10 likes) impossible with 5 approved posts on Production; error state needs a real offline test (I05) |
| U22 | Accurate comment count (roots + replies, multi-page, realtime) | `useComments.ts`, `CommentSection.tsx` | GET comments (`total` = roots only); new/update/delete/show_comment → REST sync | `useComments.test.tsx` (Production post 9 shape 7+1=8; partial pages give no count; 2-page Socket.IO sync; duplicate event no GET), `CommentSection.test.tsx` (loaded/total roots label) | Read-only: post 9 `total=7`, feed `comment_count=8` | PASS | Visual check on post 9 |
| A01 | Report list/detail/reason | `AdminReportsScreen.tsx` | GET admin/reports | parser/mock tests | Module 8 user 10/10 | PASS | — |
| A02 | Resolve/dismiss/note | `AdminReportsScreen.tsx` | PATCH admin/reports/:id/resolve | mock tests | Module 8 user acceptance | PASS | Raw mutation schema unobserved |
| A03 | Admin comment delete | `AdminCommentsScreen.tsx` | DELETE admin/comments/:id | mock tests | Module 8 user 4/4 | PASS | — |
| A04 | Reporter result notification | `NotificationsScreen.tsx` (TV1) | `report_resolved`, `ref_id` = report ID | notification tests (TV1) | **Mobile Production:** dismiss/hide/delete of reports 3/4/5 → exactly one `report_resolved` each to the reporter; listed in Thông báo (no navigation, TV1) | PASS | — |
| I01 | RBAC user/admin | `RootNavigator.tsx`, `AdminNavigator.tsx` | Bearer | admin tests | Module 8 user acceptance | PASS | — |
| I02 | Approval/rejection notifications | `NotificationsScreen.tsx` (TV1) | `post_approved`/`post_rejected`, `ref_id` = post ID | notification tests | **Mobile Production:** approve 11/13/14, reject 12 → one notification each (reject includes the reason); tapping `post_approved` opens the post | PASS | — |
| I03 | Reply notification | `NotificationsScreen.tsx` (TV1) | `new_comment`, `ref_id` = comment ID | notification tests | **Mobile Production:** admin root → post owner 1; admin reply where post owner = parent author → 1 (deduped); user reply to admin → admin 1, actor none | PASS | — |
| I04 | Unread badge/read | `useUnreadNotifications.ts` | GET/PATCH notifications | badge tests | Earlier TV1 acceptance | PASS | — |
| I05 | Loading/empty/error/offline | screens/hooks | GET endpoints | screen/hook tests; new socket REST-fallback test | **Mobile Production:** background→foreground rejoin + REST sync, draft kept during sync, empty states, pull-to-refresh; defect fixed (no REST sync while socket kept failing) | PARTIAL | Real offline not reproducible: Wi‑Fi off still had a route; needs admin rights (pf) or a physical disconnect |
| I06 | Android/iOS interface | screens/theme | — | iOS Debug build/launch on iPhone 16 Pro; iOS Release (Simulator) build | iOS user acceptance | PARTIAL | iOS is TV3's acceptance scope. Android (Release compileSdk/keystore) is a group integration issue outside TV3 iOS acceptance and is **not** PASS |
| I07 | Admin pagination | `adminReport.api.ts`, `adminComment.api.ts`, `pageGuard.ts` | GET admin lists (limit 20) | `adminPagination.test.ts` | **Mobile Production:** Quản lý bình luận 20 + 3 = 23 unique, no duplicates, stopped after page 2. Reports (7 total) have no page 2 on Production | PASS | — |
| I08 | Moderation Socket events | `useCommentSocket.ts`, `useComments.ts` | d20f099 events | mock + hook tests | **Mobile Production:** new/update/delete (user endpoints), hide → `delete_comment`, show → `show_comment` observed on a second client and on screen; admin delete + report resolution emitted nothing, screen synced on pull-to-refresh | PASS | — |

## Module 9 audit of every non-PASS item (2026-12-21)

The first table records the original requirement, source, endpoint/event, implementation and current evidence. This table records the exact remaining gap, cause, completion action and acceptance evidence. No status was promoted by this audit. Counts remain **21 PASS, 10 PARTIAL, 0 MISSING, 2 BLOCKED**.

| ID | Gap and cause | Completion action | Required acceptance evidence |
|---|---|---|---|
| U06 BLOCKED | `CommentItem` offers Reply only at depth 0. Swagger documents `parent_id` but no nesting depth; mock rejects a child parent. | Backend Developer confirms allowed depth and response tree. Only then enable nested Reply and adjust mock/UI. | Authorized test reply to a reply, correct `parent_id`, REST tree and receiver label; regression test. |
| U09 PARTIAL | `useComments.create` forwards the selected ID correctly in tests, but the selected target cannot be a child while U06 is blocked. | Resolve U06, then exercise a child target. | Request body on authorized test record and resulting Production GET tree. |
| U11 BLOCKED | `CommentItem` exposes Hide only to admin. Swagger lists PATCH hide without ownership rules; mock returns 403 for regular users. | Backend Developer confirms whether an author can hide/show their own comment. Change UI only if confirmed. | User-owned test comment hide/show and another user's 403; UI refresh and regression. |
| U17 PARTIAL | `CreatePostScreen` handles duplicate category 409 in mock tests; no approved Production duplicate mutation was observed here. | Use an approved test category and confirm selection of the existing one. | Production 409 and visible error/recovery on Simulator. |
| U21 PARTIAL | `LikedPostsScreen` uses GET, retry, refresh, pagination and focus reload after PostDetail. Read-only Production shape was previously observed; no signed-in manual acceptance in this audit. | With a test account, Like/Unlike, return, Like again, paginate and switch accounts. | Screen captures or redacted request statuses showing list isolation and refresh. |
| A04 PARTIAL | Mobile renders GET notifications; Backend generation of report-result notifications was not captured. | Backend confirms supported recipient/event; test an approved report. | Reporter receives one correct notification after admin action, without duplicates. |
| I02 PARTIAL | Mobile reads notifications; approval/rejection notification creation is Backend-owned and was not observed here. | Test approved/rejected test posts with two accounts. | Recipient, type, reference and navigation for both outcomes. |
| I03 PARTIAL | Mobile reads notifications; reply recipient and deduplication rules are Backend-owned and unobserved. | Test reply to test comment, including author equals post owner. | Exactly one correct recipient notification and no self notification. |
| I05 PARTIAL | Screens/hooks have loading, empty and error states; full device offline walkthrough is missing. | Toggle Simulator network while lists and detail are open, then reconnect. | Screen results, draft retention, successful retry and REST recovery. |
| I06 PARTIAL | iOS Debug builds and runs; Android and Release builds/device layout have no current evidence. | Build on configured Android and iOS Release environments when disk/signing allow. | Successful build logs and small/large device screenshots. |
| I07 PARTIAL | Admin adapters handle an observed 10-item page without `limit`; Production page 2 was not captured. | With admin test session, inspect populated page 2 for each list/filter. | Redacted page, total, count and order for pages 1 and 2. |
| I08 PARTIAL | Mock emits moderation Socket.IO events. Production admin-event emission was not captured. | Observe approved test moderation from a second Mobile client in the same room. | Event name/payload shape, UI refresh and REST fallback if no event. |

Current read-only Production observation: `GET /api/posts?page=1&limit=20` returned HTTP 200 with 5 posts; `GET /api/posts/9/comments?page=1&limit=20` returned HTTP 200 with 7 top-level comments and one first-level reply. The comment shape had `id`, `content`, `parent_id`, timestamps, `user_id`, `user_name`, `user_avatar`, and `replies`; values and personal data were not retained. This confirms a non-empty read contract, not permission to create deeper replies. Swagger `swagger-ui-init.js` still leaves reply depth and hide ownership undefined.

## Final acceptance checkpoint (2026-12-22)

Counts are now **22 PASS, 10 PARTIAL, 0 MISSING, 2 BLOCKED** (34 rows). The only new PASS is the added row U22 for a defect found and fixed in this pass; no existing PARTIAL or BLOCKED item was promoted.

New evidence in this pass:

- **U22 (fixed defect):** Production and mock both use `total` as the number of root comments (it drives root pagination). Mobile displayed that number as the comment count and pushed it into `PostDetail` `comment_count`, so post 9 showed 7 instead of 8. `useComments` now adds the replies present in the loaded tree. The number is exact once every root page is loaded; it is a lower bound while root pages remain unloaded.
- **U04:** a read-only GET on post 9 with `limit=2` returned 2/2/2/1 roots on pages 1–4. Production applies `limit` even though the response does not echo it.
- **U06/U09 still BLOCKED/PARTIAL:** a read-only scan of every public post's comments (posts 6–10) found no reply to a reply. The public Web client (`BLOG_URL`) shows Reply on every comment and labels replies „Trả lời {parent}“, so the Web team expects deeper replies. That is a client assumption, not proof that Backend accepts them.
- **U11 still BLOCKED:** the Web client defines `hideComment` (`PATCH /comments/{id}/hide`) but never calls it from its UI. Admin hiding uses the separate `/admin/comments/{id}/hide`. Nothing shows that an author can hide their own comment.
- **U21 still PARTIAL:** the Liked Posts endpoint documents `limit`, and the sibling endpoints `/posts` and comments apply it, so `hasNext = page*limit < total` is consistent with Production. The protected endpoint still needs signed-in manual acceptance.
- **I06 still PARTIAL:** iOS Release built for the Simulator. Android Debug fails at configuration because `~/Library/Android/sdk/ndk/28.2.13676358` is empty (4 KiB), left over from the 2026-12-21 interrupted download.

## Second acceptance pass (2026-12-23): the 10 PARTIAL items

Counts are unchanged: **22 PASS, 10 PARTIAL, 0 MISSING, 2 BLOCKED**. U06 (reply-to-reply) and U11 (own hide) stay BLOCKED until Backend confirms the permission and the contract.

U22 was revised again in this pass. The count is now shown **only** when every root comment is loaded (`loadedRoots >= total`). Until then the header reads „Bình luận“ followed by „Đã tải X/Y bình luận gốc“, and `PostDetail` receives no count. A refresh or Socket.IO/reconnect sync re-fetches every root page already open (up to 10) instead of collapsing the list to page 1. These rules are covered by regression tests.

| ID | Function | Why not PASS | Remaining work | Owner | How to accept |
|---|---|---|---|---|---|
| U09 | Correct `parent_id` | Root replies are verified; a reply's own ID cannot be a target while U06 is blocked | Backend confirms the allowed depth, then Mobile enables Reply on children | Backend → TV3 | Checklist P1 |
| U17 | Duplicate category returns 409 | Mobile handling is mock-tested only; no approved Production duplicate has been tried | Manual Production test with an approved test category | TV3 + user (test data) | Checklist P2 |
| U21 | Liked Posts | The protected GET was not observed in the UI with a signed-in session | Signed-in manual check of the list, Unlike/Like, paging and account switch | TV3 + user | Checklist P3 |
| A04 | Report-result notification | Notifications are created by Backend; none was captured | Backend confirms the event; observe one on approved test data | Backend (+ TV1 notification screen) | Checklist P4 |
| I02 | Approval/rejection notification | Same as A04 | Observe approve and reject on test posts | Backend / TV1 | Checklist P5 |
| I03 | Reply notification | Recipient and de-duplication rules belong to Backend | Observe a reply between two test accounts | Backend | Checklist P6 |
| I05 | Loading, empty, error and offline states | Present in code and tests, but no device walkthrough with the network off | Manual Simulator network toggle | TV3 + user | Checklist P7 |
| I06 | Android/iOS interface | iOS Debug and Release (Simulator) build. Android Debug builds and installs, but the emulator closed before a screen check. Android Release fails on a dependency's compileSdk | Android emulator review; Release signing is a group decision | TV3 (+ group for signing) | Checklist P8 |
| I07 | Admin page 2 | Production has fewer than one page of reports/comments, so page 2 cannot be observed | Observe page 2 once more than 10 records exist | Backend data / TV3 | Checklist P9 |
| I08 | Socket.IO events from admin moderation | Production emission was not captured | A second client watches the post during an approved admin action | Backend / TV3 | Checklist P10 |

### Production acceptance checklist (Simulator, approved test data only)

- **P1 (U09):** reply to a root comment on a test post and confirm the reply appears under that root with „Trả lời {tác giả}“. Reply-to-reply stays off until Backend answers.
- **P2 (U17):** Viết bài → create a category with an existing name. Expect a duplicate error, then select the existing category.
- **P3 (U21):** Cá nhân → Bài viết đã thích.
  - The list loads, shows the empty state if there is nothing, and refreshes on pull.
  - Open a post, Unlike, **wait for the heart to change**, go Back: the post is gone.
  - Like it again: the post is back.
  - Sign in with the second account: none of the first account's rows appear.
  - With more than 20 liked posts, scroll and confirm the next page loads with no duplicates.
- **P4 (A04):** account B reports a test comment and the admin resolves it. Check B's Thông báo for one notification. Record type/ref and duplicates; do not claim PASS if none arrives.
- **P5 (I02):** the admin approves one test post and rejects another. The author sees each notification, and the approved one opens the post.
- **P6 (I03):** B replies to a test comment by A. A gets exactly one notification and B gets none. Also try the case where the post owner is the replied-to author.
- **P7 (I05):** with a list or post open, turn the Mac network off. Expect error/retry, and a draft comment must survive. Turn the network on, press Retry, and confirm REST and Socket.IO recover.
- **P8 (I06):** on the Android emulator, log in and walk Feed, PostDetail, Comments, Liked Posts and Admin (if admin). Note any layout issue.
- **P9 (I07):** with more than 10 reports/comments, the admin scrolls to page 2 under each filter. Record the count, order and duplicates.
- **P10 (I08):** device 1 has the test post open; the admin hides or deletes a test comment. Device 1 updates without manual refresh. If it does not, record „REST only“.

## iOS-only acceptance scope (2026-12-22)

Per the user's decision, TV3 is accepted **on iOS only**, on the iPhone 16 Pro Simulator. All Android work has stopped. No NDK, Gradle, compileSdk, `react-native-image-picker` or keystore change was made, and none will be made by TV3. Android Release (compileSdk 35 dependency and debug keystore) is a **group integration issue** outside TV3's iOS acceptance. Android is not marked PASS anywhere.

Counts are unchanged: **22 PASS, 10 PARTIAL, 0 MISSING, 2 BLOCKED**. I06 stays PARTIAL because the requirement names both platforms. Its iOS side is built and launched, and its Android side is out of TV3's scope. Checklist P8 (Android) is withdrawn from TV3 acceptance. Checklists P1–P7, P9 and P10 run on the iPhone 16 Pro Simulator.

## Backend contract d20f099 and category fix (2026-12-22)

Backend confirmed contract **d20f099**. Mobile now follows it. Each status below separates three levels of evidence: **Backend verified** (contract confirmed by Backend), **Mock verified** (mock backend + automated tests) and **Mobile Production verified** (seen in the app against Production). Only the last one makes a row PASS.

| ID | Before | Now | Backend | Mock | Mobile Production |
|---|---|---|---|---|---|
| U06 Reply to a reply | BLOCKED | PARTIAL | ✔ | ✔ | pending (P1) |
| U09 Correct `parent_id` | PARTIAL | PARTIAL | ✔ | ✔ | root only; child pending (P1) |
| U11 Own hide/show | BLOCKED | PARTIAL | ✔ | ✔ | pending (P11) |
| U16 Create/select category | PASS | PARTIAL | — | ✔ | regression fixed, retest pending (P12) |
| A04 Report-result notification | PARTIAL | PARTIAL | ✔ | — (no mock notifications) | pending (P4) |
| I03 Reply notification | PARTIAL | PARTIAL | ✔ | — | pending (P6) |
| I08 Moderation Socket events | PARTIAL | PARTIAL | ✔ (admin endpoints emit nothing) | ✔ | pending (P10) |
| I02 Approval notifications | PARTIAL | PARTIAL | not covered by d20f099 | — | pending (P5) |

U16 moved from PASS to PARTIAL. The user found the bug on Production, so the earlier PASS was wrong. The fix is tested but has not yet been seen on Production.

New counts: **21 PASS, 13 PARTIAL, 0 MISSING, 0 BLOCKED** (34 rows).

### Added checklist items

- **P1 (U06/U09), updated:** on a test post, reply to a reply, then reply to that reply. Each one sits under its direct parent and is labelled „Trả lời {parent author}“. Indentation stops growing after level 3.
- **P10 (I08), updated:** hiding with Ẩn on PostDetail (or with Ẩn/Hiện in Quản lý bình luận) uses PATCH /comments/:id/hide. Device 2 should update without a manual refresh. Deleting from Quản lý bình luận and resolving a report emit nothing: device 2 updates only on focus or pull-to-refresh. That is expected behaviour, not a bug.
- **P11 (U11):** account A hides their own test comment and it disappears for everyone. The post author hides another user's test comment on their own post. An unrelated user sees no Ẩn. Admin → Quản lý bình luận → Hiện brings it back.
- **P12 (U16):** Viết bài → create a new test category. Expect „Đã tạo và chọn danh mục "X".“, the category selected, the list updated, and title/content/cover kept. Creating the same name again must select the existing category.

## Simulator acceptance on Production (2026-12-22)

Run on the iPhone 16 Pro Simulator against Production by driving the real app UI, with the user's two accounts (user and admin) and QA-only data. Full test cases are in `TV3_SIMULATOR_ACCEPTANCE_REPORT.md`.

New counts: **31 PASS, 3 PARTIAL, 0 MISSING, 0 BLOCKED** (34 rows).

| Remaining PARTIAL | Why |
|---|---|
| U21 | Paging cannot be reached: Production has 5 approved posts, so there can be at most 5 likes (limit 10). Covered by tests only. |
| I05 | A real offline test was not possible: with Wi‑Fi off the Mac still reached Production, and cutting it otherwise needs admin rights. |
| I06 | Android is outside TV3's iOS acceptance (unchanged). |

## Final close-out (2026-12-22)

Counts are unchanged: **31 PASS, 3 PARTIAL (U21, I05, I06), 0 MISSING, 0 BLOCKED** (34 rows). No row was upgraded without evidence.

- **Final review changes (TV3):** Admin report cards show „Chờ xử lý / Đã xử lý / Đã bỏ qua“ instead of the raw status (unit test). U18's PASS covers the status filters seen in the Simulator; the rejection reason is correctly available only from the detail endpoint and its UI display was not observed in the Simulator.
- **Automated checks (Node 24.22.3):** tsc, lint, Jest 24 suites 157/157, mock Backend 32/32, `git diff --check` clean; iOS Debug build and launch on iPhone 16 Pro succeeded.
- **Production data:** QA posts, comments and category removed; see `TV3_PRODUCTION_CLEANUP_LOG.md`.
- **Out of scope / dependencies:** Android (I06), TV1 notification navigation, Backend events for admin moderation.
