# mac-sim-setup.sh

Copies this repo (an uncompressed tar including `.git`, without `node_modules`, `refs`, `ios` and `android`) to `~/src/plaat.fm` on, and sets up, Margaret's Mac (`margaret@192.168.1.217`, Intel, macOS 15, Xcode 26.3) to run the Detox suite on the
`iPhone 17 Pro` simulator, from scratch. Run it from this repo on the Linux machine:

```sh
./mac-sim-setup.sh
```

Detox drives the iOS simulator through Xcode's tools, so the test runner has to run on the Mac. It can't drive a
simulator on the Mac from Linux.

## Why each command looks the way it does

Each of these broke the first install.

| Problem | Fix in the script |
|---|---|
| The private key has a passphrase and the shell has no agent | `SSH_AUTH_SOCK=/run/user/<uid>/gcr/ssh`, the desktop keyring that holds the unlocked key |
| The Mac had 2 GB free; a build needs ~15–20 GB | delete `~/Library/Developer/Xcode/iOS DeviceSupport` (23 GB of symbols copied from physical devices; Xcode copies them again when one is plugged in) |
| No Homebrew allowed | tools come from the Mac's Nix (`/nix/var/nix/profiles/default/bin/nix`, not on the SSH `PATH`) through `nix shell`, nothing installed into a profile |
| Nixpkgs 26.11 dropped `x86_64-darwin` | pin `nixpkgs/nixpkgs-26.05-darwin`, the last release that supports Intel Macs |
| `watchman` pulls `folly`, which has no cached Intel Mac build and compiles from source for a very long time | no watchman; Metro works without it |
| applesimutils (Detox needs it to find simulators) isn't in nixpkgs or Homebrew-free | build it from `wix/AppleSimulatorUtils` with Xcode into `~/.local/bin` |
| a shallow clone has no submodules, so `LNLog.h` is missing | `--recurse-submodules --shallow-submodules` |
| the submodules use `git@github.com:` URLs and the Mac has no GitHub SSH key | `git -c url.https://github.com/.insteadOf=git@github.com:` |
| `@mattermost/react-native-network-client`'s podspec runs `ios/patches/apply_patches.rb`, which patches Alamofire and Starscream in `Pods/` with `git apply` and finds the root with `git rev-parse` (`undefined method 'sub' for nil`); the copy has no `.git` | the copy is a tar of the repo including `.git` |
| `pod install`: "Unable to find a specification for `react-native-network-client-session-attributes`" | not a Mac problem: `plugins/withNetworkClientSessionAttributes.js` adds the pod to the generated Podfile, as Mattermost's Podfile does |
| the Podfile runs `ruby ios/patches/apply_patches.rb`, which finds macOS's Ruby 2.6 while CocoaPods' Nix environment loads its bundler for Ruby 3.4 (`uninitialized constant Gem::Resolver::APISet::GemParser`) | `nixpkgs#ruby_3_4` in the `nix shell`, the Ruby CocoaPods is built with |
| Xcode: `unknown type name 'RCTCxxBridge'` in WatermelonDB's `JSIInstaller` | not a Mac problem: WatermelonDB is pinned to Mattermost's `0.28.1-0` with Mattermost's patch; React Native 0.88 dropped `RCTCxxBridge` (Mattermost is on 0.83), so `patches/@nozbe__watermelondb@0.28.1-0.patch` also reads `runtime` from the `RCTBridge` proxy |
| Xcode: `sending 'slot' risks causing data races` in `expo-modules-jsi` `JavaScriptObject.swift` | not a Mac problem: Expo SDK 58 targets Xcode 27 (Swift 6.4); this Mac (Mac mini 2018, macOS 15) has Xcode 26.3 (Swift 6.2). `patches/expo-modules-jsi@58.0.24.patch` passes the slot as `UncheckedSendable`, Expo's own Swift 6.2 workaround |
| the simulator has to reach the OpenCloud stack, whose URL and OIDC issuer are `https://localhost:18000`; running it in Docker Desktop on the Mac needs host networking and filled the disk | the stack stays on the Linux machine; `pnpm mac:test` runs over `ssh -R 18000:127.0.0.1:18000`, so `localhost:18000` on the Mac is the Linux stack while the tests run |
| the stack's certificates are issued by a dev root CA (`server/docker/caddy-root.crt`) | `xcrun simctl keychain "iPhone 17 Pro" add-root-cert` |
| a full disk breaks Xcode (`error opening …/KeyboardControllerModule.d`) | keep ~15 GB free: delete old `~/Library/Developer/Xcode/DerivedData/plaatfm-*` from earlier builds |
| an SSH session has no locale, so CocoaPods' Ruby crashes (`Unicode Normalization not appropriate for ASCII-8BIT`) and Xcode then reports "The sandbox is not in sync with the Podfile.lock" | `LANG=en_US.UTF-8 LC_ALL=en_US.UTF-8` |
| `detox` and `dtrace-provider` install scripts | set to `false` under `allowBuilds` in `pnpm-workspace.yaml`; Detox doesn't need them here |
