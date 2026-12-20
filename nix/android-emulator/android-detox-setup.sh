#!/usr/bin/env bash
set -euo pipefail

# Local equivalent of mac-sim-setup.sh, for Android on this Linux machine.
# Mirrors mattermost-mobile's Detox build system (test/e2e/detox/scripts/
# run_android_gradle_build.sh + create_android_emulator.sh): installs the
# SDK packages this Expo project needs, regenerates android/ (with
# plugins/withDetoxAndroid.js applied), builds the debug APK + Detox test
# APK, and creates the detox_pixel_8_api_35 AVD from the baked template.
# Idempotent: safe to re-run. Does NOT run expo prebuild --clean (that wipes
# android/app/build and forces a full native rebuild).
cd "$(dirname "$0")/../.."

export ANDROID_HOME="${ANDROID_HOME:-$HOME/usb/android-sdk}"
export ANDROID_SDK_ROOT="$ANDROID_HOME"
export GRADLE_USER_HOME="${GRADLE_USER_HOME:-$HOME/usb/gradle}"
if ! command -v java >/dev/null 2>&1; then
  export JAVA_HOME=/run/current-system/sw
fi
export PATH="$ANDROID_HOME/platform-tools:$ANDROID_HOME/emulator:$PATH"

# The SDK lives on the LUKS USB stick (label ext4-files), which udisks mounts
# at /run/media/nathan/ext4-files. $HOME/usb/android-sdk has always been a
# symlink to it (the Gradle cache in $HOME/usb/gradle stays on the internal
# disk); recreate the symlink if the stick was mounted fresh.
if [ ! -e "$ANDROID_HOME/emulator/emulator" ] && [ -e /run/media/nathan/ext4-files/android-sdk/emulator/emulator ]; then
  ln -sfn /run/media/nathan/ext4-files/android-sdk "$ANDROID_HOME"
fi
if [ ! -e "$ANDROID_HOME/emulator/emulator" ]; then
  echo "error: no Android SDK at $ANDROID_HOME" >&2
  echo "plug in the ext4-files USB stick (it mounts at /run/media/nathan/ext4-files)" >&2
  exit 1
fi
if [ ! -e /dev/kvm ]; then
  echo "error: /dev/kvm missing; the emulator needs KVM (and write access to it)" >&2
  exit 1
fi

SDKMANAGER="$ANDROID_HOME/cmdline-tools/latest/bin/sdkmanager"

echo "=== SDK packages (RN 0.88: compileSdk 37 / targetSdk 36; emulator: google_apis API 35, as in mattermost-mobile) ==="
{ yes || true; } | "$SDKMANAGER" \
  "platform-tools" "emulator" "cmake;3.22.1" "ndk;27.1.12297006" \
  "platforms;android-37.0" "build-tools;37.0.0" \
  "platforms;android-35" "system-images;android-35;google_apis;x86_64" 2>&1 | tail -n 3

echo "=== native project + debug build ==="
[ -d node_modules ] || pnpm install
npx expo prebuild --platform android --no-install
pnpm run test:e2e:android:build

echo "=== AVD detox_pixel_8_api_35 (created/booted by the emulator script, then stopped) ==="
BOOTSTRAP_ONLY=true nix/android-emulator/create_android_emulator.sh 35 detox_pixel_8 2>&1 | tail -n 5 || true
adb wait-for-device >/dev/null 2>&1 || true
adb emu kill >/dev/null 2>&1 || true

echo
echo "built. run the suite with:  nix/android-emulator/create_android_emulator.sh"
echo "release lane:                pnpm run test:e2e:android:test-release (needs the emulator booted by the script above)"
