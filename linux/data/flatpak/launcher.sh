#!/bin/sh
# /app/bin/plaat.fm inside the sandbox.
#
# The typelibs that librest and libcloudproviders install land in
# /app/lib/girepository-1.0, which flatpak already has on the search path, so
# only ruby's own paths are set here.
set -eu

GEM_HOME="$(echo /app/lib/plaat-fm/gems/ruby/*)"
export GEM_HOME
export GEM_PATH="$GEM_HOME"

export RUBYLIB="/app/lib/plaat-fm/lib:/app/lib/plaat-fm${RUBYLIB:+:$RUBYLIB}"
export PLAAT_FM_LOCALEDIR="/app/lib/plaat-fm/locale"

exec ruby /app/lib/plaat-fm/exe/plaat.fm "$@"
