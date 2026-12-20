#!/usr/bin/env bash
set -euo pipefail

root="$(cd "$(dirname "$0")/../../.." && pwd)"
build_type="${1:-debug}"
# Anything after the build type goes to xcodebuild, e.g. ARCHS=x86_64 for an Intel simulator.
shift || true

case "$build_type" in
    debug)
        configuration="Debug"
        ;;
    release)
        configuration="Release"
        ;;
    *)
        echo "usage: $0 [debug|release]" >&2
        exit 64
        ;;
esac

# A fresh native project from app.json and the installed packages every time, so a
# stale ios/ never leaks into the build. Pods through bundler: the Gemfile pins cocoapods.
cd "$root"
EXPO_NO_GIT_STATUS=1 npx expo prebuild --platform ios --clean --no-install
(cd ios && bundle exec pod install)

xcodebuild \
    -workspace ios/plaatfm.xcworkspace \
    -scheme plaatfm \
    -configuration "$configuration" \
    -sdk iphonesimulator \
    -derivedDataPath ios/build \
    "$@"
