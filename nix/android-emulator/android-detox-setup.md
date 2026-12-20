# android-detox-setup.sh

Sets this NixOS machine up to run the Detox suite on an Android emulator,
mirroring mattermost-mobile's Detox build system (`detox/scripts/`,
`detox/create_android_emulator.sh`, `android/settings.gradle`). Run it from
this repo:

```sh
./android-detox-setup.sh
nix/android-emulator/create_android_emulator.sh   # boots the emulator + Metro, runs the suite
```

Unlike the iOS lane (see mac-sim-setup.md) this runs locally: Detox drives
Android emulators through `adb`, no second machine needed.

## Why each step looks the way it does

| Problem | Fix |
|---|---|
| The SDK lives on the LUKS USB stick (label `ext4-files`), which GNOME/udisks mounts at `/run/media/nathan/ext4-files`; `ANDROID_HOME` points at `~/usb/android-sdk`, which is not the mountpoint | `~/usb/android-sdk` is a symlink to the mounted SDK (recreated by the script if missing). `~/usb/gradle` stays a real directory on the internal disk, so the Gradle cache does not live on USB |
| `GRADLE_USER_HOME` unset in a plain shell starts Gradle from an empty `~/.gradle` | `test/e2e/detox/scripts/run_android_gradle_build.sh` defaults it to `~/usb/gradle` (dependency cache `modules-2` ~1.9 GB, build cache, wrapper dists, warm daemons) |
| RN 0.88 / Expo 58 resolve to compileSdk 37, targetSdk 36, buildTools 37.0.0, NDK 27.1.12297006 (React Native's `gradle/libs.versions.toml`); Mattermost pins 36/36/36.0.0 for RN 0.83 | install `platforms;android-37.0` + `build-tools;37.0.0` (the minor is load-bearing: there is no `platforms;android-37` package) plus the pinned NDK and CMake 3.22.1. The compileSdk gap vs Mattermost is forced by the RN version, not a choice |
| Emulator image/AVD | copied from Mattermost: `system-images;android-35;google_apis;x86_64`, AVD `detox_pixel_8_api_35` created by `nix/android-emulator/create_android_emulator.sh` from the baked `android_emulator/` template (pixel_8 profile, RAM via `MM_ANDROID_EMULATOR_RAM_MB`, quickboot choice). Note this deliberately differs from Detox's own guide, which recommends AOSP `default` images for CI — we follow Mattermost, which runs google_apis |
| Detox crashes tests on Fabric screens with the prebuilt AAR (null UIManager during context teardown → `NoSuchFieldException` via Detox's sync poll) | Detox is built **from source** as the `:detox` Gradle subproject (guarded include in generated `android/settings.gradle`, `missingDimensionStrategy 'detox', 'full'`, conditional `androidTestImplementation(project(':detox'))`), with Mattermost's null-guard patches carried as `patches/detox@20.51.4.patch` (pnpm `patchedDependencies` — the pnpm equivalent of Mattermost's postinstall script, which cannot write into the pnpm store). The prebuilt AAR from `node_modules/detox/Detox-android` remains declared as fallback |
| WatermelonDB's CMake assumes npm-flat `node_modules` (its `../` path arithmetic breaks under pnpm's symlinked store, and AGP 9 doesn't generate `BuildConfig` for libraries) | `@nozbe/sqlite` + `@nozbe/simdjson` are direct dependencies at Watermelon's exact versions (hoisted at the root, as npm hoists them for Mattermost), and `patches/@nozbe__watermelondb@0.28.1-0.patch` enables `buildConfig` for the module and makes its CMake search upward from the realpath for the RN headers |
| Debug APKs need Metro; the emulator boots headless with no display in the agent shell | `create_android_emulator.sh` (the Mattermost script) boots the emulator headless, installs both APKs, starts Metro (`npx expo start`), pre-warms the bundle, sets `adb reverse` + `metro.host=localhost`, grants runtime permissions, and keeps the display awake/focused. The Detox device config also sets `headless: true` so a bare `detox test` launch works display-less |
| Native builds are the slow part and keep dying to cache misses | never `expo prebuild --clean` (wipes `android/app/build`), never delete per-module `.cxx` dirs, don't switch ABI sets between runs. `org.gradle.caching=true` (via the config plugin, as in Mattermost's `gradle.properties`) caches completed task outputs in `~/usb/gradle/caches/build-cache-1`. The copied build script caps local runs (`parallel=false`, 2 workers, Xmx3072m); `CI=true` lifts the caps, as in Mattermost's CI |
| `/dev/kvm` is world-writable on this machine and the user is not in the `kvm` group | works as-is; if permissions tighten, adding the user to `kvm` and re-logging in is the fix (CI does the udev rule instead — see `.github/workflows/e2e-detox-android.yml`) |
| NixOS has no `/bin/bash` | copied scripts use `#!/usr/bin/env bash` (as the existing `hack/` scripts do) |

## Layout touched besides this machine

- `plugins/withDetoxAndroid.js` (+ `app.json`): the Mattermost Gradle patches
  (source `:detox` include, runner/`testBuildType`, guarded dependency,
  ProGuard rules), Mattermost's `network_security_config.xml` (cleartext +
  system/user trust anchors — the local OpenCloud stack is self-signed),
  `DetoxTest.java` with Mattermost's 360s/300s idle timeouts, and
  Mattermost's `gradle.properties` values (Xmx4096m, caching, no edge-to-edge).
- `test/e2e/detox/` is not a package (`detox` is a root devDependency):
  `scripts/run_detox.sh`,
  `scripts/run_android_gradle_build.sh` (scoped `app:assembleAndroidTest`),
  `create_android_emulator.sh` + `android_emulator/` template.
- `.detoxrc.json` (repo root): builds go through the gradle script, AVD
  `detox_pixel_8_api_35`, no `reversePorts` (the emulator script owns the
  `adb reverse` + `metro.host` setup in CI; locally the emulator NAT +
  Detox's own launch suffice).
- `.github/`: `prepare-android-build` gained Mattermost's Gradle
  `modules-2` cache (from their `e2e-test-build` action pair, with
  `pnpm-lock.yaml` in the key hash because `android/` is generated);
  `ci.yml`, `codeql-analysis.yml` (+ config) and `github-release.yml` added
  in Mattermost's shape; `e2e-detox-android.yml` mirrors their
  `e2e-android-template-v2` dispatch-run job (KVM udev rule, Xvfb, SDK and
  AVD caches, bootstrap boot, `TESTS_ONLY` run) as a single manual job —
  this repo has no test-system dispatch/stack provisioning to split it into
  parent-build + workers like theirs.
