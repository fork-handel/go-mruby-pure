#!/usr/bin/env bash
set -euo pipefail

export SSH_AUTH_SOCK=/run/user/$(id -u)/gcr/ssh
MAC=margaret@192.168.1.217

pkill -f "[s]sh $MAC" || true

ssh $MAC 'lsof -ti tcp:8081 | xargs kill -9 2>/dev/null; pkill -9 -f "[n]ix.*shell|[p]od install|[x]codebuild|[e]xpo run:ios|[d]etox|[c]ucumber-js" || true; pgrep -lf "[n]ix.*shell|[p]od install|[x]codebuild|[e]xpo run:ios|[d]etox|[c]ucumber-js" || echo "nothing running"'
