#!/usr/bin/env bash
set -euo pipefail

export SSH_AUTH_SOCK=/run/user/$(id -u)/gcr/ssh
MAC=margaret@192.168.1.217
NIX="/nix/var/nix/profiles/default/bin/nix --extra-experimental-features 'nix-command flakes'"
ssh $MAC 'rm -rf ~/Library/Developer/Xcode/iOS\ DeviceSupport'

ssh $MAC 'rm -rf /tmp/AppleSimulatorUtils && git -c url.https://github.com/.insteadOf=git@github.com: clone --depth 1 --recurse-submodules --shallow-submodules https://github.com/wix/AppleSimulatorUtils.git /tmp/AppleSimulatorUtils && cd /tmp/AppleSimulatorUtils && ./buildForBrew.sh ~/.local && rm -rf /tmp/AppleSimulatorUtils'

tar cf - -C "$(dirname "$0")/../.." --exclude=node_modules --exclude=./refs --exclude=./ios --exclude=./android --exclude=./server/opencloud/upstream . | ssh $MAC 'rm -rf ~/src/plaat.fm && mkdir -p ~/src/plaat.fm && tar xf - -C ~/src/plaat.fm'

ssh $MAC "cd ~/src/plaat.fm && export LANG=en_US.UTF-8 LC_ALL=en_US.UTF-8 && PATH=~/.local/bin:\$PATH $NIX develop ~/src/plaat.fm/nix/ios-emulator -c bash -c 'set -o pipefail; (pnpm install && pnpm exec expo prebuild --platform ios && pnpm run test:e2e:ios:build) 2>&1 | tee ~/plaat-build.log'"

ssh $MAC 'xcrun simctl boot "iPhone 17 Pro" || true; xcrun simctl keychain "iPhone 17 Pro" add-root-cert ~/src/plaat.fm/server/docker/caddy-root.crt; ~/.local/bin/applesimutils --list --byName "iPhone 17 Pro" --maxResults 1'
