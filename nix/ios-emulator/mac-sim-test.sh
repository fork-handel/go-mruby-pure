#!/usr/bin/env bash
set -euo pipefail

export SSH_AUTH_SOCK=/run/user/$(id -u)/gcr/ssh
MAC=margaret@192.168.1.217
NIX="/nix/var/nix/profiles/default/bin/nix --extra-experimental-features 'nix-command flakes'"
ssh -t -R 18000:127.0.0.1:18000 $MAC "cd ~/src/plaat.fm && export LANG=en_US.UTF-8 LC_ALL=en_US.UTF-8 && PATH=~/.local/bin:\$PATH $NIX develop ~/src/plaat.fm/nix/ios-emulator -c pnpm run test:e2e:ios:test $*"
