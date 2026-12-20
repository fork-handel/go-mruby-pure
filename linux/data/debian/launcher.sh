#!/bin/sh
# /usr/bin/plaat.fm
#
# No GI_TYPELIB_PATH: Debian puts every typelib in the multiarch
# girepository-1.0 directory, which girepository already searches. Only ruby's
# own paths are set, and they point at the gems this package owns rather than
# at anything Debian ships.
set -eu

GEM_HOME="$(echo /usr/lib/plaat.fm/gems)"
export GEM_HOME
export GEM_PATH="$GEM_HOME"

export RUBYLIB="/usr/lib/plaat.fm/lib:/usr/lib/plaat.fm${RUBYLIB:+:$RUBYLIB}"
export PLAAT_FM_LOCALEDIR="/usr/lib/plaat.fm/locale"

exec ruby /usr/lib/plaat.fm/exe/plaat.fm "$@"
