#!/usr/bin/env bash
set -euo pipefail

root="$(cd "$(dirname "$0")/../../.." && pwd)"
build_type="${1:-debug}"

case "$build_type" in
    debug)
        assemble_task="assembleDebug"
        ;;
    release)
        assemble_task="assembleRelease"
        ;;
    *)
        echo "usage: $0 [debug|release]" >&2
        exit 64
        ;;
esac

# This machine's Gradle home (cache + wrapper dists) lives on the internal
# disk at ~/usb/gradle; without this a plain shell would start from an empty
# ~/.gradle and rebuild/re-download everything.
export GRADLE_USER_HOME="${GRADLE_USER_HOME:-$HOME/usb/gradle}"

gradle_args=()

if [[ "${CI:-false}" != "true" ]]; then
    gradle_args+=("-Dorg.gradle.parallel=false")
    gradle_args+=("-Dorg.gradle.workers.max=${MM_GRADLE_WORKERS_MAX:-2}")
    gradle_args+=("-Dorg.gradle.jvmargs=-Xmx${MM_GRADLE_XMX_MB:-3072}m -XX:+HeapDumpOnOutOfMemoryError -Dfile.encoding=UTF-8")
fi

# A fresh native project from app.json and the installed packages every time, so a
# stale android/ (old autolinking paths, old plugin output) never leaks into the build.
cd "$root"
EXPO_NO_GIT_STATUS=1 npx expo prebuild --platform android --clean --no-install

cd "$root/android"
./gradlew "${gradle_args[@]}" "$assemble_task"
