#!/bin/sh
# /usr/bin/plaat.fm, installed by data/fedora/plaat.fm.spec
#
# No GI_TYPELIB_PATH: Fedora ships every typelib in the default
# girepository-1.0 directory, inside the library package that owns it, and
# girepository already searches there. Only ruby's own paths are set, and they
# point at the gems this package owns rather than at anything Fedora ships.
set -eu

GEM_HOME="$(echo /usr/lib64/plaat.fm/gems)"
export GEM_HOME
export GEM_PATH="$GEM_HOME"

export RUBYLIB="/usr/lib64/plaat.fm/lib:/usr/lib64/plaat.fm${RUBYLIB:+:$RUBYLIB}"
export PLAAT_FM_LOCALEDIR="/usr/lib64/plaat.fm/locale"

exec ruby /usr/lib64/plaat.fm/exe/plaat.fm "$@"
