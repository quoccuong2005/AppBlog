# TV3 known limitations

- Reply-to-reply: the mock Backend explicitly rejects a parent that itself has a parent. Production support is unverified; no mutation was sent for this audit.
- Own comment hide: the mock Backend returns 403 for a regular user. Production author permission is unverified.
- Liked Posts: Production GET shape was observed and the new screen is implemented; manual UI and Unlike refresh are pending acceptance.
- Admin lists: Production returned short page 1 lists without `limit`; the adapter now handles the 10-items/15-total regression. A populated Production page 2 is still needed to confirm default page size and ordering.
- Deleted report target with both `post_id` and `comment_id` null cannot be identified by the current response contract; parser reports an error rather than inventing a target.
- Backend-generated approval, reply and report outcome notifications were not captured in this audit.
- Production moderation Socket.IO events were not directly observed. REST refresh remains available.
- Android/Release build evidence and device review are tracked in the final test report.

The workspace had about 1.3 GiB free after iOS Debug build. An automatic approval review rejected direct deletion of obsolete AppBlog build caches. Release and Android builds were not attempted with insufficient disk space; the group needs to free space and verify signing before claiming those artifacts.

## Recheck on 2026-12-21

Available disk space is now 7.1 GiB after a successful iOS Debug rebuild; the 1.3 GiB figure above is a historical checkpoint. iOS Release and Android remain unbuilt, so neither is accepted. A fresh native build can consume several GiB and Release signing is not configured beyond the debug keystore. Safe options are to move unrelated personal files using the owner's normal backup workflow or use a machine with more free space; no caches, SDKs, Simulators, source, or personal files were deleted here.

An Android Debug build attempt triggered download of NDK 28.2.13676358. The attempt was interrupted when free space reached 5.4 GiB before native compilation; the SDK cleaned its temporary download automatically and free space returned to 7.1 GiB. Plan for an estimated 12–15 GiB free before retrying, about 5–8 GiB additional space. This is a planning margin, not a measured build minimum. Android Release currently uses the debug keystore in `android/app/build.gradle`; production signing remains a separate dependency.

The new `usePagedList` regression prevents duplicate IDs within a response page as well as across pages. This is automated evidence only; signed-in Liked Posts manual acceptance, account switching, and Production pagination remain pending. A fresh read-only public Comments GET now confirms one nested reply in a non-empty response. It still does not establish reply-to-reply permission. Production Socket.IO WebSocket handshake and join/leave were rechecked; moderation events and notification generation require authorized test mutations.

## Final acceptance checkpoint (2026-12-22)

- **Comment count:** the count is exact once every root page is loaded (fewer than 20 roots in the default page). For posts with more root pages, replies under unloaded roots are not yet counted. Backend `total` counts roots only.
- **Liked Posts:** an Unlike followed by an immediate Back, before the PostDetail `POST /like` returns, may show the post until the next refresh. The like flow belongs to TV2.
- **Reply-to-reply and own hide:** both remain BLOCKED. The Web client's assumptions are not Backend proof.
- **Android:** the build is blocked by an empty `ndk/28.2.13676358` directory. Reinstalling NDK 28.2 through `sdkmanager` (about 2 GiB download) needs the owner's approval. Disk space is 42 GiB, which is sufficient. A Release APK still uses the debug keystore.
- **Node:** the environment needs Node ≥ 22.11, and the default shell `node` is 20. Use nvm Node 24.22.3.
- **Notifications:** navigation from `NotificationsScreen` (TV1) covers only `post_approved`. Comment, reply and report-result notifications do not open a target.

## Second acceptance pass (2026-12-23)

- The NDK issue is resolved, and Android Debug builds and installs. An on-screen check on the emulator is still pending.
- **Android Release is blocked by a dependency outside TV3.** `react-native-image-picker@8.3.0` hardcodes compileSdk 35, while fbjni 0.8.1 requires ≥ 36. There are two options, each needing a group or TV1 decision: (a) upgrade `react-native-image-picker` to a release that honours the root compileSdk, or (b) add a root Gradle override of the library compileSdk. A real release keystore is also required.
- **Comment count:** the header hides the number while root pages remain unloaded and shows „Đã tải X/Y bình luận gốc“ instead. This replaces the earlier lower-bound behaviour. A refresh keeps at most 10 open root pages. Beyond 200 roots, refreshing reloads the first 10 pages, and the user can load more again.

## iOS-only acceptance scope (2026-12-22)

Per the user's decision, TV3 is accepted **on iOS only**, on the iPhone 16 Pro Simulator. All Android work has stopped. No NDK, Gradle, compileSdk, `react-native-image-picker` or keystore change was made, and none will be made by TV3. Android Release (compileSdk 35 dependency and debug keystore) is a **group integration issue** outside TV3's iOS acceptance. Android is not marked PASS anywhere.

## Backend contract d20f099 (2026-12-22)

- **Hidden comments cannot be shown again by non-admins after a reload.** Public GET omits hidden comments, so the comment author or post author loses access to them. Showing them again is admin-only (Quản lý bình luận → Hiện). Until a reload, the toggle follows the REST resync.
- **Admin delete and report resolution emit no Socket.IO event** (by contract). Open PostDetail screens on other devices update on focus or pull-to-refresh, not instantly.
- **A hidden parent hides its whole subtree** from public GET, so its replies disappear with it.
- **Notification navigation (TV1):** `new_comment` and `report_resolved` notifications are listed but cannot be tapped to navigate. `ref_id` is a comment ID or a report ID, and there is no endpoint resolving it to a post. Reported to TV1; not changed by TV3.
- **Liked Posts `total`** may count likes on non-approved posts. Mobile stops on a short page, so the visible list can be shorter than `total`.
- **Deep threads:** indentation stops at level 3 for iPhone width. Deeper replies rely on the „Trả lời {author}“ label.

## Simulator acceptance (2026-12-22)

- **Offline test:** a real offline test was not possible on this Mac. With Wi‑Fi off, Production was still reachable, and blocking it otherwise needs admin rights. I05 stays PARTIAL.
- **Liked Posts paging:** cannot be reached on Production (5 approved posts against a limit of 10). Covered by tests only.
- **Socket.IO drops:** Production drops idle connections every few minutes. Clients reconnect and REST-sync.
- **Admin delete has no event:** deletions through `/admin/comments` and report resolution reach other open screens only on focus or pull-to-refresh, as the contract says.
- **Backend:** reports resolved with `delete_comment` vanish from the report list. Deleting a post or comment also removes every report that targets it (seen again during cleanup: reports 3, 4, 6 disappeared with their targets), so report history is not kept.
- **Rejection reason (corrected):** the list endpoint `GET /users/me/posts` has no `reject_reason`, so the My Posts card cannot show it. The detail endpoint `GET /users/me/posts/:id` returns it, and Edit Post shows „Lý do từ chối: …“ from it (unit-tested). That screen was not opened in the Simulator for a rejected post, so the UI display has no Simulator evidence.

## Final close-out (2026-12-22)

- **Scope:** iOS only (iPhone 16 Pro Simulator, Debug). No Android build, signing, NDK/Gradle, Release build or physical device was verified by TV3.
- **TV1 dependency:** notification navigation for `new_comment` and `report_resolved` remains TV1's; TV3 did not change NotificationsScreen.
- **Backend dependency (d20f099):** admin delete and report resolution emit no Socket.IO event; hidden comments can be shown again only by an Admin; a hidden parent hides its subtree; idle Production sockets drop and the app re-syncs over REST; there are no delete endpoints for reports or notifications.
- **Production test data:** cleaned up (see [TV3_PRODUCTION_CLEANUP_LOG.md](TV3_PRODUCTION_CLEANUP_LOG.md)). Notifications from the acceptance run remain in the two test accounts.
- **Admin report status:** now shown in Vietnamese; verified by unit test and the iOS build, not re-observed in the Simulator.
