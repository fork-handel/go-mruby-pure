# iOS File Provider and watchOS handoff

27 December 2026 · Base commit `a44ad31` · Uncommitted working tree

## Start here

**Files can browse, but iOS reports “Syncing is paused”.** The user saw an error icon on a folder. The Watch displays the account URL. Storage and notification presentation still need on-device verification. The user accepts a full rewrite of either target. Validate each behavior against device evidence.

**First fix the change callback in [Enumerator.swift](../targets/file-provider/Enumerator.swift).** The installed iPhoneOS 26.2 SDK declares `enumerateChanges(for:from:)` with an `NSFileProviderSyncAnchor`. Our method is named `enumerateChanges(for:startingAt:)` and takes an `NSFileProviderPage`. It does not implement the optional protocol method, so Swift can compile the target while iOS cannot call our change handler. The device logged repeated root event-stream failures with Cocoa error 3328 (unsupported feature). This mismatch is a strong explanation. Confirm the cause by tracing a real callback and checking that throttling clears.

Do **not** simply rename the method and leave its body intact. It ignores the incoming anchor, recursively scans every drive and shares one snapshot across all containers. Activating it unchanged could trigger an expensive account-wide crawl on each change request.

## Which code is on the phone?

| Component | Last verified state |
| --- | --- |
| iPhone XR named `Iphone6000` | Installed the first development IPA in place using `bin/install-ios-locally`. The file is `/private/tmp/plaat-companions-1798376856.ipa`. |
| Live JavaScript | Metro delivered the encoded domain ID fix after installation. The phone reported one signed-in account and one registered domain. |
| Second native build | Started with `bin/build-ios-locally`. See `/tmp/plaat-fixed.log` and the build status below. It includes URL decoding before keychain access and the Watch usage-only display. It still has the wrong change callback. |
| Watch | The phone initially reported the Watch app absent, then installed and context submitted. The user confirmed the URL appeared. Direct Watch inspection failed with Bluetooth pairing error 1035. |

Changes made after EAS compressed the project can reach this development client via Metro for JS only. Swift changes require a new archive and install. Preserve the existing working tree, including edits that predate this session. Keep `certs/`, signing material and device logs out of Git.

**Build status at handoff** — The second archive was still compiling in Xcode. Its output path matches `/private/tmp/plaat-fixed-domains-*.ipa`. Check the log for “Build successful” and the exact path before installing. The second build had not been installed when this note was written.

## Evidence and changes

- [App startup](../src/app/_layout.tsx) now starts both managers after database initialization. The old module-level calls could subscribe before the app database existed.
- [Domain reconciliation](../packages/core/managers/file_provider.ts) originally passed a raw server URL. At 13:34:49 the iPhone logged an invalid argument and specifically rejected slash and colon in domain identifiers. Encoding the URL with `encodeURIComponent` allowed registration. At 13:35:20 refresh and drive listing both returned HTTP 200 and the extension listed three drives. At 13:51:56 a WebDAV PROPFIND returned 207 and the extension listed 34 items. This proves browsing only.
- [Native bridge](../modules/file-provider/ios/FileProviderDomainModule.swift) signals that authentication has been resolved and requests root enumeration. This cannot fix unsupported change tracking. Inspect the actual domain before attributing daemon errors to this app. A separate trash error -2011 appeared in a shared log without confirmed ownership.
- [Extension startup](../targets/file-provider/FileProviderExtension.swift) now decodes the domain ID once before constructing the API. [Session.swift](../targets/file-provider/Session.swift) must use the original server URL for both reading and writing internet-password and OIDC entries. The first installed binary could read through the App Group mapping but wrote rotated tokens under the encoded ID. A temporary development migration reconciled one such rotation at 13:35:54 and was removed. **The old extension refreshed again at 13:51:55.** Check for a newer encoded entry before spending another refresh token. Compare expiry and account identity, verify the canonical write before retiring any duplicate, and never restore a signed-out account. Do not log tokens or request headers.
- [Watch sync](../packages/core/managers/watch_sync.ts) sends the latest account, quota and notification snapshot through WCSession. App Group defaults alone cannot transfer data to another device. [Watch UI](../targets/watch/content.swift) reads local defaults populated by the receiver. The phone logged usage present, no positive limit and zero notifications. The old UI required a positive limit to show usage. The new branch displays bytes used alone. An empty notification store does not establish whether the server has unread notifications.

## Reference and implementation plan

Use [Filen’s Swift enumerators at the inspected revision](https://github.com/FilenCloudDienste/filen-ios-file-provider/blob/065a4c4195970dcb63ca74b3e86c9c95c609d870/FilenFileProviderExtension/FileProviderEnumerator.swift) and [change-feed tests](https://github.com/FilenCloudDienste/filen-ios-file-provider/blob/065a4c4195970dcb63ca74b3e86c9c95c609d870/FilenFileProviderTests/ChangeFeedTests.swift). A temporary clone is at `/tmp/plaatdebug.n6xNnO/filen`. Filen has a cache and change feed that this project does not yet have.

1. Separate the working set from ordinary directory listings. Filen pairs a working-set listing with the anchor from the same snapshot. For directories without incremental history it returns nil and expires unexpected change requests. A nil directory anchor alone is not evidence of failure.
2. Give the working set a valid initial baseline, persist versions per account and scope, honor the supplied anchor, and expire unknown anchors. Avoid globally diffing unrelated directories. Signal the working set when relevant changes arrive. Validate cancellation, paging and replay after extension restart.
3. Log the callback type, container kind, counts and NSError domain/code. Avoid private paths. Verify the selector against the installed SDK with the command below. Test remote create, rename, edit and delete in a disposable folder, then test local edits, offline recovery and token refresh. Verify no paused banner or repeated throttling after relaunch.
4. Confirm the Watch received the new native build. Test finite quota, usage without a limit, a known unread notification, switching accounts and signing out. Confirm stale account content clears. Check the phone notification fetch and store before changing the Watch renderer.

## Resume on this Mac

Run from the repo root. Use the project scripts and the existing Metro instance. The user also runs Metro on another machine. Confirm the intended server before starting or switching one. The local instance was explicitly requested later and ran under project PM2 on port 8081. The Mac firewall was already disabled and was left unchanged.

```sh
tail -n 8 /tmp/plaat-fixed.log
df -h .
xcrun devicectl list devices
curl -s http://localhost:8081/status
grep -E 'plaat-fp|plaat-watch' .pm2/logs/metro-out.log | tail -n 20
grep -n 'fromSyncAnchor:' "$(xcrun --sdk iphoneos --show-sdk-path)/System/Library/Frameworks/FileProvider.framework/Headers/NSFileProviderEnumerating.h"
```

The temporary logs under `/tmp/plaatdebug.n6xNnO/` are `phone.log`, `provider.log` and `sync.log`. Check timestamps before relying on them. For a fresh stream run the following and reproduce in Files while the phone is unlocked.

```sh
nix develop --command idevicesyslog --no-colors -x |
  grep --line-buffered -Ei 'plaat-fp|plaat-watch|fileproviderd.*(fetch-event-stream|throttle|syncanchor|paused)'
```

In Xcode attach by process name to `fileprovider` before opening Files. Break on extension initialization, currentSyncAnchor and the corrected change method. For the Watch select `watchapp` and the paired Watch, then attach separately to `plaatfm` on iPhone. A submitted context on iPhone is not a Watch delivery acknowledgment.

For a fresh build after native fixes, confirm the connected phone and use an explicit new artifact path. Preserve app data by installing in place.

```sh
ipa="/private/tmp/plaat-sync-$(date +%s).ipa"
bin/build-ios-locally --output "$ipa" && DEVICE=Iphone6000 bin/install-ios-locally "$ipa"
```

Disk space was tight. CocoaPods cache cleanup recovered about 1 GB. The user authorized `~/Desktop/clear-space.sh` for disk issues. It removes active Nix/EAS temporary directories, archives and simulator devices. Do not run during a build. The repo instructions reference TESTING.md, which was absent. Checks so far include Swift type checks, mocked JS sign-in/sign-out and domain resume, and real device logs. End-to-end change synchronization and the updated Watch display remain unverified.
