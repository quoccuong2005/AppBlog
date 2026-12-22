# TV3 — Production test-data cleanup log

Date: 2026-12-22. Backend: Production, contract d20f099.
Scope: only records created by the TV3 Simulator acceptance run
(see [TV3_SIMULATOR_ACCEPTANCE_REPORT.md](TV3_SIMULATOR_ACCEPTANCE_REPORT.md)).
Accounts are named by display name and role only. No e-mail, password, token or
screenshot is stored here.

Test accounts: **YoungTruong** (user id 6, role user) and **Nguyen Quoc Cuong**
(user id 4, role admin).

## 1. Evidence captured before cleanup

Queried through the public REST API with the two test accounts (no database
access).

### Posts created by the acceptance run (author: YoungTruong, id 6)

| ID | Title | Category | Status before cleanup | Acceptance use |
|---|---|---|---|---|
| 11 | TV3 QA 2212 bai kiem thu da sua | TV3 QA 2212 (8) | approved — **publicly visible** | create, edit, approve, like/unlike |
| 12 | TV3 QA 2212 bai tu choi | TV3 QA 2212 (8) | rejected, `reject_reason` = "Nội dung quá ngắn" | reject flow |
| 13 | TV3 QA 2212 bai bao cao an | TV3 QA 2212 (8) | hidden | post report → resolve with hide |
| 14 | (deleted during acceptance) | — | already gone | post report → resolve with delete |

`GET /users/me/posts/12` returned `reject_reason: "Nội dung quá ngắn"`; the list
endpoints `/users/me/posts` and `/admin/posts?status=rejected` do not include it.

### Category

| ID | Name | Posts in any status (admin lists) |
|---|---|---|
| 8 | TV3 QA 2212 | 11, 12, 13 only — all by YoungTruong. No other user's post. |

### Comments on post 7 "TV3 Title Only Updated" (TV3 test post, author YoungTruong)

Every comment on post 7 was created by the acceptance run; post 7 had no other
comments.

| ID | Author | Parent | Content | State before cleanup |
|---|---|---|---|---|
| 20 | YoungTruong | — | QA goc 1 | visible |
| 21 | YoungTruong | 20 | QA cap 1 | visible |
| 22 | YoungTruong | 21 | QA cap 2 | visible |
| 23 | YoungTruong | 22 | QA cap 3 | visible |
| 24 | YoungTruong | 23 | QA cap 4 | visible |
| 26 | Nguyen Quoc Cuong | — | QA admin goc realtime | visible |
| 27 | Nguyen Quoc Cuong | 24 | QA admin tra loi cap 5 | hidden |
| 28 | YoungTruong | 26 | QA user tra loi admin | hidden |
| 31 | Nguyen Quoc Cuong | — | QA admin trong luc go | hidden (report 4) |
| 32 | YoungTruong | — | QA ban nhap dang go | visible |

Comments 25, 29, 30, 33, 34, 35 were already deleted during acceptance.

### Reports created by the acceptance run

| ID | Target | Reporter | Status |
|---|---|---|---|
| 3 | comment 26 | YoungTruong | dismissed (admin note "QA ghi chu admin: bo qua") |
| 4 | comment 31 | YoungTruong | resolved (hide) |
| 6 | post 13 | Nguyen Quoc Cuong | resolved (hide) |
| 7 | post 14 | YoungTruong | resolved (delete) — no longer listed (cascade) |
| 5 | comment 33 | — | resolved (delete) — no longer listed (cascade) |

Reports 1 and 2 belong to another user and were not touched.

### Not touched (real data)

Posts 4, 5 ("Hihi", pending), 6, 8, 9, 10 and their comments; reports 1, 2;
categories 1–7; all user accounts; post 7 itself (kept as the TV3 test post).

## 2. Cleanup performed (one request per record, each checked before the next)

| Step | Request | Result |
|---|---|---|
| Hide the public QA post first | `PATCH /admin/posts/11/hide` | 200; public `GET /posts/tv3-qa-2212-bai-kiem-thu` → 404 |
| Delete QA posts | `DELETE /admin/posts/11`, `/12`, `/13` | 200 each |
| Delete QA comments on post 7 (leaves first) | `DELETE /admin/comments/{27,28,24,23,22,21,20,26,31,32}` | 200 each |
| Delete QA category (after confirming 0 posts, none by other users) | `DELETE /admin/categories/8` | 200 |
| Unsent admin draft in "Viết bài" | — | Form state is in memory only (no AsyncStorage); the admin session was logged out, and the form on the Simulator is empty |

## 3. State after cleanup (verified through the API)

- `GET /categories`: AI, Backend, D, Dasjdsagh, Help, Study, Trí tuệ nhân tạo — category 8 gone.
- `GET /posts/7/comments`: `total: 0`. `/admin/comments` lists no comment on post 7.
- YoungTruong's posts: 8 "Jojo", 7 "TV3 Title Only Updated", 6 "D", 5 and 4 "Hihi" (pending) — all pre-existing.
- `/admin/reports`: only reports 1 and 2 (another user's, untouched). QA reports 3, 4 and 6
  were removed by the Backend together with their target comment/post (cascade); no report
  was deleted directly — the API has no report-delete endpoint.
- Likes: none left by the acceptance run (post 10 was liked and unliked).
- The temporary local credentials file used by the API helper was deleted; no Socket.IO
  watcher is running.

## 4. Remaining (no suitable endpoint — kept and recorded)

- **Notifications** created by the acceptance run stay in the two test accounts' inboxes
  (YoungTruong: ids 20, 23, 24, 26–37 — `new_comment`, `post_approved`, `post_rejected`,
  `report_resolved`; Nguyen Quoc Cuong: ids 25, 38, 39). The API has no delete endpoint for
  notifications; they are visible only to the two test accounts.
- **Post 7** "TV3 Title Only Updated" (TV3 test post from earlier modules) is kept, approved,
  comments unlocked, now with 0 comments.
