# TV3 Module 8 API contract

Checked 2026-12-17 against [Production Swagger](https://blogbackend-weld.vercel.app/api-docs) and unauthenticated read-only requests. The Swagger operation definitions for these endpoints do **not** publish response schemas. No authenticated Production response has been captured yet. Fields and envelope in the mobile parsers are provisional until the admin session is used for read-only observation.

| Endpoint | Swagger documented | Production observed | Mock tested |
|---|---|---|---|
| `GET /api/admin/reports` | Bearer; query `status` (`pending`, `resolved`, `dismissed`), `page`; 200 | Without Bearer: 401 | Filter, page, role guard |
| `PATCH /api/admin/reports/{id}/resolve` | Bearer; body `action` (`dismiss`, `delete_post`, `hide_post`, `delete_comment`, `hide_comment`), optional `admin_note`; 200 | Not sent | All five actions, note, validation, already processed |
| `GET /api/admin/comments` | Bearer; query `post_id` integer, `page`; 200 | Without Bearer: 401 | Filter, page, role guard |
| `DELETE /api/admin/comments/{id}` | Bearer; 200 | Not sent | Delete, 403, 404 |

Swagger does not document search for either list or a list page size parameter. The client sends `page` and the documented filter only. The client accepts a top-level list or `data` envelope and reads `pagination.total_pages`, `totalPages`, or `total` when present. Each entity is validated at runtime. The exact Production list envelope, nullable fields, target summary, author fields, and pagination values remain unverified.

The client offers post actions only for post reports, comment actions only for comment reports, and dismiss for both. This target rule follows the action names and is mock tested; Swagger does not describe the target/action matrix. `admin_note` is optional in Swagger. The client does not require a note. The mock limits it to 500 characters as a **mock-only rule**, because Swagger gives no maximum.

Mock behavior that is not a Production guarantee: resolving a pending report sets `resolved` or `dismissed`; repeat resolve returns 409; deleting a comment also deletes replies; successful comment moderation emits `delete_comment`. Production Socket.IO event emission from admin routes remains unverified. Mobile never emits a server event. Read-only REST refresh remains the fallback.

Authentication uses the existing `apiClient` and Keychain-backed Bearer session. No Production moderation mutation has been executed by the agent.

## Authenticated Production GET observation (2026-12-17)

Using the existing `apiClient` session on iPhone 16 Pro, all four `GET /admin/reports?page=1` filters and `GET /admin/comments?page=1` returned HTTP 200. Only field names, types, nullability and enum values were collected; no personal values, headers or tokens were recorded. Temporary instrumentation was removed.

Reports response: `{reports: array, total: number, page: number}`. `pending` and unfiltered each returned two entries, one post report and one comment report. `resolved` and `dismissed` returned empty arrays. Report fields observed: `id:number`, `reason:string`, `status:'pending'`, `admin_note:null`, `created_at:string`, `resolved_at:null`, `reporter_name:string`, `reporter_email:string`, `post_id:number|null`, `post_title:string|null`, `comment_id:number|null`, `comment_content:string|null`, `resolved_by_name:null`. Production did not return `target_type` or `target_id`; the non-null `post_id` or `comment_id` identifies the target. This was the cause of the parser error. Resolved and dismissed item shapes remain unobserved because those lists were empty.

Comments response: `{comments: array, total: number, page: number}`. Ten items were present. Observed fields: `id:number`, `content:string`, `is_hidden:boolean`, `created_at:string`, `user_id:number`, `user_name:string`, `post_id:number`, `post_title:string`. No `parent_id` appeared in sampled records; the client treats it as nullable. Pagination beyond page 1, deleted targets and Production mutations remain unverified.

User acceptance later confirmed all five documented resolve actions and optional admin note work against Production. The agent did not capture raw mutation responses or Production Socket.IO moderation events. The previously observed read-only schemas remain the direct response evidence.
