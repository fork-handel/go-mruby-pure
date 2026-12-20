#!/usr/bin/env bash
set -euo pipefail

export SSH_AUTH_SOCK=/run/user/$(id -u)/gcr/ssh
MAC=margaret@192.168.1.217

ssh -t $MAC 'tail -n 100 -F ~/plaat-build.log'
