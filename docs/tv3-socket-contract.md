# TV3 Comments REST and Socket.IO contract

Source: contract supplied by the team leader on 2026-12-15. This document records the contract for Modules 6 and 7; no client is implemented here.

## Comments REST (Module 6)

Base URL: `https://blogbackend-weld.vercel.app/api`.

| Method | Path | Request |
| --- | --- | --- |
| GET | `/posts/:postId/comments` | Synchronize comments on opening a post and after reconnecting. |
| POST | `/posts/:postId/comments` | `{content}` for a comment or `{content, parent_id}` for a reply. |
| PATCH | `/comments/:id` | Edit a comment; exact body was not supplied. |
| PATCH | `/comments/:id/hide` | Hide a comment; exact body was not supplied. |
| DELETE | `/comments/:id` | Delete a comment. |
| POST | `/comments/:id/report` | Report a comment; exact body was not supplied. |

Mutations send `Authorization: Bearer <access_token>`. Response schemas, pagination and authorization rules beyond this statement remain unverified.

## Socket.IO (Module 7)

- URL: `https://blogbackend-weld.vercel.app`; path: `/socket.io`.
- Connect directly. The current handshake does not require JWT. The leader reports a successful production WebSocket connection.
- Client emits `join_post(postId)` when opening a post or reconnecting, and `leave_post(postId)` when leaving. The argument is the post ID directly.
- Server emits `new_comment` with `{id, content, parent_id, created_at, user_name, user_avatar}`.
- Server emits `update_comment` with `{id, content}`.
- Server emits `delete_comment` with `{id}` when a comment is deleted or hidden.
- Server emits `show_comment` with `{id}`. Fetch comments again on this event to synchronize the content.
- Merge a POST response and `new_comment` by comment ID to avoid duplicates. Insert a reply under its `parent_id`.
- Fetch comments on opening a post and after reconnecting to fill gaps in event delivery.

Event ID types, error events, room implementation, and ordering guarantees were not supplied.
