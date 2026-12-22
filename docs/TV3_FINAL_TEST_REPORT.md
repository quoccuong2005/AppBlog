# TV3 final test report

## Baseline

Node 24.22.3. At Module 9 start: `npx tsc --noEmit` exit 0; `npm run lint` exit 0; `npx jest --watchman=false --runInBand` exit 0 (baseline 118 tests); `npm run mock:test` exit 0 (28 tests). iOS signing remains configured through `AppBlog/AppBlog.entitlements`; no signing flag was disabled.

## Module 9 checks

Regression cases added for the observed Liked Posts response, admin lists where server sends 10 items per page with total 15 and no `limit`, and switching report filter while a mutation is pending. Final command results and build evidence will be filled after the final verification run.

The Production read-only Liked Posts GET returned HTTP 200. This does not prove Unlike refresh, nested reply mutation, notification delivery, or admin Socket.IO event emission. Manual acceptance is required for the new screen and the full demo sequence.

## Final command results

| Command | Exit | Result |
|---|---:|---|
| `npx tsc --noEmit` | 0 | PASS |
| `npm run lint` | 0 | PASS |
| `npx jest --watchman=false --runInBand` | 0 | 23 suites, 125/125 PASS; 0 failed, 0 skipped |
| `npm run mock:test` | 0 | 28/28 PASS |
| `git diff --check` | 0 | PASS |

iOS Debug `xcodebuild` succeeded with existing signing; app was installed and launched on iPhone 16 Pro Simulator in Production data mode. iOS Release and Android Debug/Release were not built: free disk space was about 1.3 GiB after the incremental iOS build. Android SDK platforms 35–37, Java 17 and the project's debug keystore are present, but there is no Release signing configuration beyond the debug keystore. Release APK delivery remains a group blocker. An automatic review rejected a direct cache deletion command, so this audit did not reclaim build caches by that method.

## Recheck on 2026-12-21

Node 24.22.3. All five commands in the table were actually rerun after the Module 9 pagination change: TypeScript exit 0, ESLint exit 0, Jest exit 0 (23 suites, 125 passed, 0 failed/skipped), mock integration exit 0 (28 passed, 0 failed/skipped), and `git diff --check` exit 0. New regressions: `__tests__/usePagedList.test.tsx` proves duplicate IDs are removed both within one response page and across pages; `__tests__/LikedPostsScreen.test.tsx` verifies PostDetail return reload, error retry and pull refresh. An earlier ordinary Jest run printed a delayed-exit advisory; a second run with `--detectOpenHandles` exited 0 with no handle reported, 123/123 passing. The final 125-test run exited normally.

Read-only Production checks returned HTTP 200 for public posts (5) and comments on post 9 (7 roots, one reply). The non-empty reply shape matched the parser's documented field names. An unauthenticated Socket.IO client connected using WebSocket, joined post 9, then left; this verifies handshake and client event transmission only, not delivery of mutation events. Production user/admin mutations were not executed in this recheck.

The iOS Debug rebuild (`npm run ios -- --udid 143FA434-3F8A-4B3E-B4A2-894D8199D3EB --no-packager`) exited 0, installed and launched successfully on iPhone 16 Pro Simulator. Metro `/status` returned HTTP 200, `APP_DATA_MODE` was `production`, and the signed-in home feed rendered without a launch crash. This verifies startup and public-feed display, not the remaining manual flows. Release and Android builds remain unverified; disk space after this build was 7.1 GiB. A fresh React Native Android build and iOS Release build can each require several additional GiB, so they should be attempted after confirming a safe working margin and Release signing details. No caches or personal data were removed.

Android Debug was attempted with `./gradlew :app:assembleDebug --no-daemon --console=plain` and Node 24/Java 17. Gradle required NDK 28.2.13676358, while only NDK 27 was installed. During the SDK download, free space fell from 7.1 to 5.4 GiB before native compilation, so the build was interrupted (exit 130) to avoid filling the disk. The SDK automatically removed its temporary download and free space returned to 7.1 GiB. **Android Debug is not PASS.** A practical target is at least 12–15 GiB free before retrying a fresh NDK install plus React Native build, approximately 5–8 GiB more than currently available; this is an estimate, not a measured exact minimum. Android Release additionally needs a real Release signing setup: `android/app/build.gradle` currently points its release variant to the debug keystore. iOS Release build was not started with the current disk margin; `xcodebuild -showBuildSettings` confirmed a Release configuration exists but does not prove it builds or signs successfully.

## Final acceptance run (2026-12-22)

The default shell `node` was v20.20.2. Metro crashed under it with `Promise.withResolvers is not a function`, and `package.json` requires Node ≥ 22.11. Every command below was run under **Node v24.22.3** (nvm). A preliminary run under Node 20 also passed with the same counts.

| Command | Exit | Result |
|---|---:|---|
| `npx tsc --noEmit` | 0 | PASS |
| `npm run lint` | 0 | PASS |
| `npx jest --watchman=false --runInBand` | 0 | 24 suites, 127/127 passed; 0 failed, 0 skipped |
| `npm run mock:test` | 0 | 28/28 passed; 0 failed, 0 cancelled, 0 skipped |
| `git diff --check` (plus trailing-space scan of untracked files) | 0 | PASS |

**New regressions (+2 cases, +1 suite):**

- `useComments.test.tsx`: the Production post 9 shape (7 roots plus 1 reply) yields a count of 8.
- `CommentItem.test.tsx`: the reply label names the parent author, and Reply appears only at root level.

**Builds:**

- **iOS Debug:** `npm run ios -- --udid 143FA434-… --no-packager` exited 0, installed and launched on iPhone 16 Pro (iOS 18.4). Metro `/status` reports `packager-status:running`. The app opened on the Login screen because no Keychain session remained, without a crash.
- **iOS Release (Simulator):** `xcodebuild -configuration Release -sdk iphonesimulator` reported BUILD SUCCEEDED (exit 0). Signing for a device or archive was not verified.
- **Android Debug:** `./gradlew :app:assembleDebug` FAILED (exit 1) during configuration with `[CXX1101] NDK at …/ndk/28.2.13676358 did not have a source.properties file`. That directory is empty (4 KiB). The run also needed `ANDROID_HOME` exported, which was set for the shell only. **Android is NOT PASS.** Free disk space is 42 GiB, so space is no longer the blocker.

**Read-only Production checks:**

- `/posts` with `limit=2`: pages 1–2 returned 2 items each, `total=5`, `limit` echoed.
- Comments on post 9 with `limit=2`: pages 1–4 returned 2/2/2/1 roots, `total=7`, `limit` not echoed.
- Comments on every public post: no reply to a reply exists.
- `/users/me/liked-posts` without a token returned 401.

No Production mutation was made.

## Second acceptance pass (2026-12-23)

**Source changes:** `useComments.ts` now exposes `count`, which is null until every root comment is loaded, together with `loadedRoots`. A refresh or Socket.IO sync re-fetches every root page already open, up to 10. `CommentSection.tsx` shows a count only when it is exact; otherwise it shows „Đã tải X/Y bình luận gốc“.

All commands were run under Node v24.22.3.

| Command | Exit | Result |
|---|---:|---|
| `npx tsc --noEmit` | 0 | PASS |
| `npm run lint` | 0 | PASS |
| `npx jest --watchman=false --runInBand` | 0 | 24 suites, **131/131** passed; 0 failed, 0 skipped |
| `npm run mock:test` | 0 | 28/28 passed |
| `git diff --check` | 0 | PASS |

**New or updated regressions:**

- `useComments.test.tsx`:
  - exact count for the post 9 shape;
  - no count while root pages remain (20/25), then 28 after page 2;
  - a `new_comment` sync re-fetches pages 1 and 2 and yields 24;
  - an already-known event triggers no GET.
- `CommentSection.test.tsx`: the „Đã tải 20/25 bình luận gốc“ label appears and `onCountChange` is not called.

**Android:**

- **SDK:** `~/Library/Android/sdk`. The `ndk/28.2.13676358` directory contained only `.installer/.installData`. It was reinstalled with the user's approval via `sdkmanager --install "ndk;28.2.13676358"` (exit 0). It is now r28c, 2.8 GiB, with a valid `source.properties`.
- **Debug:** `./gradlew :app:assembleDebug` (Java 17, `ANDROID_HOME` exported in the shell only) reported **BUILD SUCCESSFUL** in 3m58s and produced `app-debug.apk` (147 MiB).
- **Emulator:** the APK installed on AVD `MobileApp_Android` (Pixel 7, API 36, arm64) with `adb install` returning Success, and the launch intent was sent with `adb reverse` for 8081. The emulator window then shut down gracefully, as the emulator log shows, before a screenshot was taken. **The Android on-screen run is not verified.**
- **Release:** `./gradlew :app:assembleRelease` **FAILED** (exit 1) at `:react-native-image-picker:checkReleaseAarMetadata`. `com.facebook.fbjni:fbjni:0.8.1` requires compileSdk ≥ 36, but `react-native-image-picker@8.3.0` hardcodes `compileSdkVersion 35` and ignores the root `compileSdkVersion = 37`. No dependency version or Gradle configuration was changed. Even after this is fixed, the release variant still signs with `debug.keystore`.

**iOS:** after the JS change, the Debug app on iPhone 16 Pro was relaunched against Metro. The signed-in Production home feed rendered without a crash. Free disk space is now 30 GiB.

## iOS-only acceptance scope (2026-12-22)

Per the user's decision, TV3 is accepted **on iOS only**, on the iPhone 16 Pro Simulator. All Android work has stopped. No NDK, Gradle, compileSdk, `react-native-image-picker` or keystore change was made, and none will be made by TV3. Android Release (compileSdk 35 dependency and debug keystore) is a **group integration issue** outside TV3's iOS acceptance. Android is not marked PASS anywhere.

**Final rerun (Node v24.22.3):**

| Command | Exit | Result |
|---|---:|---|
| `npx tsc --noEmit` | 0 | PASS |
| `npm run lint` | 0 | PASS |
| `npx jest --watchman=false --runInBand` | 0 | 24 suites, 131/131 passed |
| `npm run mock:test` | 0 | 28/28 passed |
| `git diff --check` | 0 | PASS |

Source was unchanged since the previous 131-test run. This rerun is fresh evidence for the commit.

**iOS:** the Debug app on iPhone 16 Pro (iOS 18.4) was relaunched against the restarted Metro and rendered the signed-in Production feed. Production REST status codes and the Socket.IO handshake are recorded in the Integration Report.

The Android results recorded above are historical and are not part of TV3 acceptance.

## Backend contract d20f099 run (2026-12-22, Node 24.22.3)

| Command | Result |
|---|---|
| `npx tsc --noEmit` | exit 0 |
| `npm run lint` | exit 0, 0 warnings |
| `npx jest --watchman=false --runInBand` | 24 suites, **154/154** passed |
| `npm run mock:test` | **32/32** passed |
| `git diff --check` | clean |
| `npm run ios -- --udid <iPhone 16 Pro> --no-packager` | exit 0, installed and launched; app rendered PostDetail from Production |

New or updated tests:

- `CommentItem.test.tsx`: Reply at every depth with the exact target, 8-level tree with indentation capped at 3, hidden/locked/signed-out, hide permissions (comment author, post author, admin, unrelated, signed out), actions disabled while busy.
- `CommentSection.test.tsx`: reply-to-reply sends `parent_id` 2; Backend 400 for an invalid or hidden parent keeps the draft and shows the error; the post author sees Ẩn and must confirm; an unrelated user sees no Ẩn.
- `useComments.test.tsx`: hiding a parent resyncs and the subtree leaves; `show_comment` resyncs and restores; a failed PATCH is sent once and not retried; a duplicate tap is ignored.
- `AdminModerationScreens.test.tsx`: the admin can show again (with reload) and hiding asks for confirmation; a failed PATCH is not retried and triggers no reload.
- `adminPagination.test.ts` (rewritten): `guardedHasNext`, explicit `limit` 20 for admin lists, Liked Posts short/empty-page stop.
- `usePagedList.test.tsx`: an empty page ends paging; `pageSize` is forwarded.
- `likedPost.test.ts`: limit 10.
- Category: `CreatePostScreen.test.tsx`, `content-api.test.ts` (Production created shape, single POST, GET fallback, unsynced error, 409).
- Mock: 3-level chain, invalid/hidden parent 400, hide permissions and public GET without hidden, admin delete and report resolution emit no Socket.IO event.

No Production mutation was performed by the agent. Mobile Production checks P1, P4, P6, P10, P11 and P12 still need the user's signed-in acceptance on approved test data.

## Simulator acceptance run (2026-12-22)

Driven on the iPhone 16 Pro Simulator against Production; test cases are in `TV3_SIMULATOR_ACCEPTANCE_REPORT.md`.

After the two fixes, under Node 24.22.3:

- TSC 0
- ESLint 0 / 0 warnings
- Jest 24 suites, 156/156; added: `CreatePostScreen` stale-error test and `useCommentSocket` REST-fallback test
- mock 32/32
- `git diff --check` clean
- iOS Debug build exit 0, app launched

## Final close-out run (2026-12-22, Node 24.22.3)

| Command | Result |
|---|---|
| `npx tsc --noEmit` | exit 0 |
| `npm run lint` | exit 0 |
| `npx jest --watchman=false --runInBand` | 24 suites, **157/157** (added: „report cards show the status in Vietnamese“) |
| `npm run mock:test` | **32/32** |
| `git diff --check` | clean; untracked new files checked for trailing whitespace |
| `npm run ios -- --udid <iPhone 16 Pro> --no-packager` | built and launched; Home loaded from Production |

Mobile Production results: see `TV3_SIMULATOR_ACCEPTANCE_REPORT.md` (31 PASS, 3 PARTIAL). Not observed in the Simulator and therefore not claimed: Edit Post showing a rejection reason, and the Vietnamese report status after the fix (unit-tested). Android was not built or tested (out of TV3 scope).
