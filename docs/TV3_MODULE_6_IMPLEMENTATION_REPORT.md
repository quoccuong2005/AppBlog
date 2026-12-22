# TV3 Module 6 — Implementation report

## Git and baseline

Branch `feature/tv3-comments-rest` starts at `5340cf7a80c0f5036887db287f96be46236a8f35`, the verified Keychain fix. `origin/main` was `5952a1c2f1555b7da023c7ad753262bc6bad4103` when checked. The working tree was clean before Module 6 changes. The earlier Podfile.lock and PrivacyInfo.xcprivacy changes belong to the parent Keychain branch; Module 6 does not modify them. Node 24.22.3. Baseline: iOS Debug build and Keychain acceptance 5/5; Jest 85/85 in band; mock tests 18/18.

## Contract and verification

See [TV3_MODULE_6_API_CONTRACT.md](TV3_MODULE_6_API_CONTRACT.md). Swagger documents the six REST endpoints and request bodies. The agent's read-only Production GET returned an empty comment page; the agent did not send Production mutations or capture a non-empty response JSON. The user later confirmed Production acceptance 25/25 through direct use of the app. The mock contract is only an automated test fixture.

## Architecture and files

- `src/api/comment.models.ts`: runtime parsing, nullable fields, numeric/string ID comparison and recursive duplicate removal.
- `src/api/comment.api.ts`: REST methods; GET uses the existing public Axios client, mutations the authenticated client with its existing token refresh behavior.
- `src/hooks/useComments.ts`: request lifecycle, page cursor, refresh, retry, mutation lock, cancellation and generation check to reject stale responses. Final review also gates rendered items by post ID.
- `src/components/comments/CommentSection.tsx`: comment list, errors, retry, actions, report sheet and composer integration.
- `src/components/comments/CommentItem.tsx`: author details, nested replies, owner/admin controls and hidden state.
- `src/components/comments/CommentComposer.tsx`: multiline draft, reply/edit mode, client length guard and busy state.
- `src/screens/posts/PostDetailScreen.tsx`: replaces the existing placeholder without changing post content, Like, Report Post, author navigation or admin actions; parent refresh also refreshes comments and server total updates the count. The section is keyed by post ID so a switched post remounts with fresh state.
- `mock-backend/routes/comments.js`, `mock-backend/app.js`: mock REST endpoints for local tests only. APP_DATA_MODE remains production.
- `__tests__/comment.models.test.ts`, `__tests__/useComments.test.tsx`, `__tests__/CommentSection.test.tsx`, `mock-backend/tests/comments.node-test.js`: parser, state, UI and integration coverage.
- `docs/TV3_MODULE_6_API_CONTRACT.md`, this report: verification boundaries and acceptance notes.

Data flows from `PostDetailScreen` to `CommentSection`, then `useComments` to `commentApi`, the existing Axios clients and the server; confirmed mutations trigger a page-one fetch, then the UI updates. No Socket.IO client was added.

## Authorization and errors

The viewer ID comes from `AuthContext`. Own comments show edit/delete; admins show hide/show; signed-in non-owners can report. Reply is offered only on root comments, because the mock allows one level and Production depth is undocumented. A locked post remains readable and blocks new comment/reply controls. The backend remains the authority for all operations. API failures preserve the draft and show the server/error message. `401`, `403`, `404`, validation and duplicate-report errors use the existing Axios error translation; no mutation is automatically retried after an uncertain result.

A successful mutation is followed by GET page 1 because Swagger does not define mutation response schemas. A refresh error preserves visible comments. Failed page-one refresh retries page one; failed load-more retries its page. AbortController and generation checks prevent older requests from changing current post state.

## Test and build results

- `npx tsc --noEmit`: exit 0.
- `npm run lint`: exit 0.
- `npx jest --watchman=false`: exit 0; 14 suites, 94 tests passed. This includes the existing PostDetailScreen regression suite.
- `npm run mock:test`: exit 0; 20 tests passed.
- `git diff --check`: exit 0.
- iOS Debug build: exit 0 (`BUILD SUCCEEDED`) with signing enabled; install and launch on iPhone 16 Pro Simulator both exit 0. The app shows the Production feed. No runtime crash was observed at launch. The new CommentSection has not been manually exercised on a Production post.

The results above are from the agent's direct checks before final review. The final review re-runs the five commands after the post-switch regression fix; its results are recorded below.

## User-confirmed Production acceptance

The user reports direct Production acceptance on iPhone 16 Pro Simulator: display and create comments **6/6**, nested replies **5/5**, edit/delete **4/4**, permissions and moderation **6/6**, regression **4/4**; total **25/25 PASS**. This is the user's acceptance result. The agent did not observe these 25 interactions or collect response JSON from them, and does not present them as agent-run API tests.

Final review found and fixed a transient cross-post display risk during a fast switch between posts. A regression test now checks that the new post never renders the old post's comment IDs. This scenario was not specifically identified in the user-supplied acceptance breakdown and should be checked again when convenient.

## Final review verification

- `npx tsc --noEmit`: exit 0.
- `npm run lint`: exit 0.
- `npx jest --watchman=false --runInBand`: exit 0; 14 suites, 95 tests passed.
- `npm run mock:test`: exit 0; 20 tests passed.
- `git diff --check`: exit 0.

## Unverified and blocked

The user verified the Production interactions above. Exact non-empty response JSON, backend limits for content/reason, and undocumented authorization rules remain unrecorded by the agent. Client uses a 2000-character content guard; the existing ReasonSheet caps report reason at 500. These are client limits, not documented server limits. Admin fallback posts that are not public may return 404 from the public Comments GET; the UI shows the server error and does not assume they accept comments.

## Manual acceptance checklist

1. On a public post, verify comment list, empty state, refresh and pagination.
2. Sign in and create a comment; reopen the post and confirm persistence.
3. Reply to a root comment, edit/delete an owned comment, and verify the count.
4. Report another user's comment; verify server feedback, including duplicate-report response.
5. As admin, test hide/show and lock/unlock; locked posts should still show existing comments.
6. Confirm no mock data appears in Production mode and that an API error keeps the draft.

No Production mutation was sent by the agent. PR #9 for the Keychain prerequisite remains open against main as of final review. Module 6 is based on its head commit `5340cf7`; while PR #9 is unmerged, `fix/ios-baseline-keychain` is the appropriate base for a separate Module 6 PR. No Module 6 PR was created.

## Follow-up review after commit 76a5030

The report flow now shows success only when `comments.report()` returns `true`. If a concurrent mutation holds the hook lock and the call returns `false`, ReasonSheet stays open and displays a retry message. A regression test covers this case; the report behavior should be checked manually if accepting this follow-up build.

[PR #8](https://github.com/quoccuong2005/AppBlog/pull/8) was open and unmerged when checked. It makes `FeedPost.comment_count` nullable and edits the old comments placeholder in `PostDetailScreen.tsx`; Module 6 replaces that placeholder, so the two branches may conflict in this file. Its screen test also expects the exact text “Bình luận” when the API omits a count, whereas Module 6 renders a count supplied by Comments GET. Do not merge without resolving both the hunk and the expected UI behavior. No merge or rebase was performed here.

## Integration with merged TV2 PR #8

After PR #8 and PR #9 merged into main at `970dd245b78f1fb2438fd9eff9743a580af46226`, merging `origin/main` produced one content conflict in `PostDetailScreen.tsx`. The integration keeps TV2's nullable `comment_count` model and Module 6's `CommentSection`. Before a successful Comments GET, the detail title reads “Bình luận”; after success it displays the server total, including a real zero. `PostCard` omits the count when it is unknown instead of showing a fabricated zero. The TV2 feed API and screen tests remain in place; a Module 6 regression test covers loading versus successful empty comments.

## Final status note (Module 9 audit)

The earlier follow-up wording above is historical. The user subsequently accepted Module 6 on Production with 25/25 checks. Module 9 retains that acceptance while separately tracking reply-to-reply as a requirement gap pending Backend permission evidence.
