# TV3 code study guide

| Topic | File / function | Purpose | Likely question |
|---|---|---|---|
| Models | `src/api/models.ts`, `feed.models.ts`, `comment.models.ts` | Parse IDs, nullable fields and pages | Why validate API data at runtime? |
| API services | `post.api.ts`, `comment.api.ts`, `adminReport.api.ts`, `likedPost.api.ts` | Encode routes and DTOs | Why keep network calls outside screens? |
| Axios/auth | `src/api/client.ts`, `src/auth/AuthContext.tsx` | Bearer, refresh, Keychain session | How is a failed refresh handled? |
| List state | `src/hooks/usePagedList.ts` | Page, retry and cancellation | How are stale responses prevented? |
| Forms | `CreatePostScreen.tsx`, `EditPostScreen.tsx` | Create/edit and category selection | What happens on category 409? |
| My/Liked Posts | `MyPostsScreen.tsx`, `LikedPostsScreen.tsx` | Status and liked lists | Why reload on focus? |
| Comments tree | `CommentItem.tsx`, `CommentSection.tsx`, `useComments.ts` | Nested read and mutations | Why is reply-to-reply gated? |
| Socket lifecycle | `socket.client.ts`, `useCommentSocket.ts` | Room, reconnect and listener cleanup | Why sync through REST after reconnect? |
| Admin | `AdminReportsScreen.tsx`, `AdminCommentsScreen.tsx` | Role-specific moderation | How is a duplicate submit prevented? |
| Tests | `__tests__/`, `mock-backend/tests/` | Parser, UI and integration evidence | Which tests use Production? |

## Module 9 review notes

- `src/hooks/usePagedList.ts` owns AbortController lifecycle, refresh, retry, page cursor and ID deduplication. It now removes duplicate IDs within each page as well as across pages; `__tests__/usePagedList.test.tsx` covers this. Root navigation unmounts signed-in screens on sign-out, which aborts pending list requests; two-account visual acceptance remains pending.
- `src/screens/LikedPostsScreen.tsx` reloads on focus after returning from `PostDetailScreen`; `src/api/likedPost.api.ts` parses the documented Production GET. Unlike/Like is performed by the existing `feedApi.toggleLike` in PostDetail, so returning to the list is the synchronization point. `__tests__/LikedPostsScreen.test.tsx` verifies return reload, error retry and pull refresh.
- `src/components/comments/CommentItem.tsx` gates Reply at depth 0 and Hide to admin. Swagger omits depth and author-hide permission; do not expand those controls until Backend confirms. A non-empty Production GET confirmed one level of `replies`, not a deeper write.
- `src/hooks/useCommentSocket.ts` joins/leaves a room and triggers REST synchronization on each new room session. WebSocket handshake was rechecked on 2026-12-21; delivery of Production mutation events still needs authorized two-client tests.
- `src/screens/NotificationsScreen.tsx` reads and marks notifications. Backend owns generation, recipient selection and deduplication; the Mobile list alone does not verify those rules.
- Evidence hierarchy: direct command output and redacted Production read-only observations are separate from mock regression tests and previous user-reported manual acceptance. The final requirements matrix preserves PARTIAL/BLOCKED where Production behavior is still unknown.

## Final checkpoint notes (2026-12-22)

- `useComments.total` returns the server root `total` plus `countReplies(items)`. The Backend `total` paginates roots only. Likely question: why not trust `total` directly? Because replies arrive nested and are not counted in it.
- `CommentItem` passes `replyToName` to its children, so each reply names its parent's author. Since d20f099 the Reply button appears at every depth (see below).

## Backend contract d20f099 notes (2026-12-22)

- `CommentItem`: `canHide = own || postOwner || isAdmin` mirrors the Backend rule for PATCH /comments/:id/hide. `MAX_INDENT_DEPTH` limits visual nesting only; the data tree keeps every level.
- `CommentSection.toggleHide`: asks for confirmation only when hiding, because showing again is not destructive. It calls `useComments.toggleHide`, which is guarded by `mutationLock` (a duplicate tap returns false) and is never retried. A REST resync follows success.
- `useComments.handleDeleteComment/handleShowComment`: both simply resync from REST. Likely question: why not remove the node locally? Because `delete_comment` is also emitted for a hide, which can be undone. GET is the single source of truth, and it also removes a hidden parent's subtree.
- `src/api/pageGuard.ts` `guardedHasNext(rawCount, page, limit, total)`: a short or empty page ends paging. Used by the admin reports/comments and Liked Posts adapters. Likely question: why not trust `total`? Liked-posts `total` can count non-approved posts, and an endless GET loop is worse than stopping early.
- `categoryApi.create`: one POST, then GET /categories as the source of truth. `CategoryCreatedUnsyncedError.created = true` tells the UI the row exists, so it must not POST again.

## Acceptance fixes (2026-12-22)

- `PostForm.edited(setter)`: wraps each field setter (and category selection) so that a previous validation or server error is cleared as soon as the user edits.
- `useCommentSocket` `restFallback()`: on `connect_error`, it asks for one REST sync per outage. Likely question: why not on every error? Reconnection retries every few seconds, and one GET is enough until the socket is back. After a successful join it resets, and the normal post-join sync runs.

## Final review (2026-12-22)

- `AdminReportsScreen` `statusLabels`: maps `ReportStatus` to Vietnamese text for the card; an unexpected value falls back to the raw status. Likely question: why not reuse the filter labels? The filter list also has „Tất cả“ and is keyed by `Filter`; a separate `Record<ReportStatus, string>` lets TypeScript force a label for every status.
- Rejection reason: `postApi.myPostDetail` (`GET /users/me/posts/:id`) is the only source of `reject_reason`; `EditPostScreen` always loads it when the list item lacks content, which is why the reason appears there and not on the My Posts card.
