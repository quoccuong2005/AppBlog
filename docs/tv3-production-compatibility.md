# TV3 production compatibility audit

Date: 2026-12-15. Frontend base branch: `feature/tv3-my-posts` at `1e9f376`. Reference backend commit: `9919333ba8a9a66ad5431fc8a88bc3c2e730e031`.

## Evidence and access

- Swagger: <https://blogbackend-weld.vercel.app/api-docs> (read via its published `swagger-ui-init.js`).
- Production read-only response: <https://blogbackend-weld.vercel.app/api/categories> returned `{"categories":[{"id":1,"name":"Backend","slug":"backend","description":null,"post_count":"1"}]}`.
- Production read-only response: <https://blogbackend-weld.vercel.app/api/posts/toi-da-dep-trai-nhu-nao> returned a `post` object with `user_id`, `category_id`, `title`, `content`, `thumbnail`, `status`, `comment_locked`, `reject_reason`, `created_at`, and `updated_at`.
- Production read-only response: <https://blogbackend-weld.vercel.app/api/posts/3/comments?page=1&limit=10> returned `comments`, `total`, `page`; comments contain nested `replies` and `parent_id`.
- Backend source URL <https://github.com/quoccuong2005/Blogbackend> returned 404 through both Git and the GitHub connector. Controller, service, middleware, and socket behavior at the reference commit are **BLOCKED**.

The observed public Post shape confirms `user_id` for that endpoint only. It does not prove the shapes of Create, Edit, or My Posts responses.

## Swagger contract

| Area | Verified request contract | Response / rules still blocked |
| --- | --- | --- |
| Auth | JWT Bearer; `POST /auth/login` with email/password, `POST /auth/refresh-token` with `refresh_token`, `POST /auth/logout` with optional `refresh_token`, `GET /auth/me` with Bearer | Token response shape, expiry, rotation, logout invalidation, role rules |
| Categories | `GET /categories` public; `POST /categories` with required name, optional description; documented `201`, `409` | POST response shape, creation permissions beyond Bearer |
| Posts | `POST /posts` with required title/content and optional category_id/thumbnail per Swagger; `PATCH /posts/{id}` accepts those fields; Bearer required | Mutation response shapes; whether category is required in production; ownership and status transitions |
| My Posts | `GET /users/me/posts`, query page/limit/status (pending, approved, rejected, hidden); Bearer | Response envelope, pagination fields, author/category fields, edit rights |
| Comments | `GET /posts/{postId}/comments` public with page/limit; POST content and optional parent_id; PATCH content; DELETE, hide, report endpoints | Mutation responses, permission rules, moderation transitions |
| Reports | `GET /admin/reports` with status/page; `PATCH /admin/reports/{id}/resolve` with action and admin_note; Bearer | Response shapes, admin role enforcement, transition rules |
| Admin comments | GET with post_id/page, DELETE and hide endpoints; Bearer | Response shapes and moderation rules |

Swagger documents status codes only for selected endpoints. Codes not documented there should not be inferred from the mock server.

## Socket.IO contract for Module 7

The team leader supplied the production Socket.IO and Comments REST contract on 2026-12-15. It is recorded in [tv3-socket-contract.md](tv3-socket-contract.md). No Socket.IO client has been implemented here.

## Frontend compatibility

- `parseCategory` now accepts a nonnegative safe integer or decimal digits string for `post_count` and returns a number. Mock numeric data is unchanged.
- `parsePost` now maps the observed public `user_id` to canonical frontend `author_id`, while retaining `author_id` from mock data. Other required fields remain runtime validated.
- Production Create/Edit/My Posts responses are unverified. Their strict parser and pagination requirements may fail. No fixture was invented for them.
- My Posts currently exposes Edit for pending/rejected based on mock rules. Production permissions are unverified; the backend must remain authoritative.

## Environment update

The app now defaults to production. Changing `APP_DATA_MODE` to `mock` explicitly enables the local server for development; automated API tests use isolated Axios adapters and mock server integration tests call the local server directly. Keychain service names include the data mode, so a legacy or mock session is not restored in production. Future build configuration can expose a development URL without editing a source literal. Keep AuthContext and Axios client, and route all data through HTTP API rather than connecting mobile directly to PostgreSQL.
