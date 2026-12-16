# TV3 Module 6 — Comments REST contract

Verified 2026-12-16 against [Production Swagger](https://blogbackend-weld.vercel.app/api-docs/) (the Swagger UI's `swagger-ui-init.js`) and read-only requests to the Production API. Base URL: `https://blogbackend-weld.vercel.app/api`.

| Method | Path | Swagger request | Swagger status | Auth |
| --- | --- | --- | --- | --- |
| GET | `/posts/{postId}/comments` | `postId` integer; optional `page`, `limit` integers | 200 | None declared |
| POST | `/posts/{postId}/comments` | `{content: string, parent_id?: integer}` | 201 | Bearer |
| PATCH | `/comments/{id}` | `{content: string}` | 200, 403 | Bearer |
| DELETE | `/comments/{id}` | — | 200 | Bearer |
| PATCH | `/comments/{id}/hide` | — | 200 | Bearer |
| POST | `/comments/{id}/report` | `{reason: string}` | 201 | Bearer |

Swagger does not define response JSON schemas, field limits, nesting depth, ownership rules for delete/hide, or locked-post behavior. The client treats the backend as the final authority for authorization and displays returned errors. The 200/201 statuses above are documented, not verified by mutation; no Production mutation was sent.

## Production observed

`GET /api/posts?page=1&limit=20` returned three public posts with IDs 9, 8 and 6 and `comment_count` equal to `"0"`. `GET /api/posts/9/comments?page=1&limit=20` returned HTTP 200 with `{ "comments": [], "total": 0, "page": 1 }`. No non-empty Production comment response was available. Therefore author fields, parent/replies representation, timestamps and hidden status remain unverified on Production. The parser supports the field names in the existing team contract and tolerates absent nullable fields; an incompatible non-empty Production payload will need adjustment after observation.

## Mock-only rules

The local mock returns `{comments,total,page,limit}` with nested `replies`, uses author `user_id` and `user_name`, permits one reply level, rejects new comments on locked posts, and restricts hide to admins. These are test behaviors, not claims about Production. Client content max 2000 and report reason max 500 are UI guards, not documented Production limits.
