#!/usr/bin/env bash
#
# Every icon the app ships, rendered from the one square master.
#
# assets/brand/src/*.inkscape.svg still carry live <text>, not outlines, so
# they only render correctly with the fonts they were drawn in -- which is why
# those live in assets/fonts rather than somewhere on the machine that drew
# them. fontconfig is pointed at that directory for the run.
#
# The renderers come from the flake devShell (librsvg, imagemagick, fontconfig),
# so run this inside the shell:
#
#   nix develop --command hack/brand-icons.sh
#
set -euo pipefail

cd "$(dirname "$0")/.."

MASTER=assets/brand/src/plaatfm-favicon-coloured.inkscape.svg
WORDMARK=assets/brand/src/plaatfm-logo-transparent.svg
BRAND=assets/brand
GTK_ICONS=linux/share/icons/hicolor

# The sizes hicolor actually indexes (its index.theme). A directory outside
# that set is never searched, so an icon installed into one is invisible --
# which is how 180x180 ended up shipping and showing nothing.
HICOLOR_SIZES=(16 22 24 32 36 48 64 72 96 128 192 256 512)

# What the web build and the stores ask for, by name rather than by theme.
declare -A NAMED=(
  [favicon-32.png]=32
  [apple-touch-icon.png]=180
  [icon-512.png]=512
  [icon-1024.png]=1024
)

# Inkscape keeps the page colour in sodipodi:namedview, and rsvg-convert does
# not read it -- rendering with a transparent background instead, which is how
# the brand's dark square went missing from every icon.
page_colour() {
  grep -oP 'pagecolor="\K[^"]*' "$1" | head -1
}

render() {
  # $1 svg, $2 size, $3 out
  rsvg-convert --width="$2" --height="$2" --keep-aspect-ratio \
    --background-color="$BACKGROUND" "$1" --output="$3"
}

# Assigned without `local` on purpose: the EXIT trap runs after main has
# returned, and `set -u` turns a gone-out-of-scope name into a failure.
main() {
  # fontconfig reads $XDG_DATA_HOME/fonts, so the repo's fonts are the only
  # ones this run needs; whatever is installed on the machine is irrelevant.
  fontroot=$(mktemp -d)
  trap 'rm -rf "${fontroot:-}"' EXIT
  mkdir -p "$fontroot/fonts"
  cp assets/fonts/*.otf assets/fonts/*.ttf "$fontroot/fonts/"
  export XDG_DATA_HOME="$fontroot"
  fc-cache -f "$fontroot/fonts" >/dev/null 2>&1 || true

  BACKGROUND=$(page_colour "$MASTER")
  echo "background: ${BACKGROUND:-none}"

  for missing in "Syne" "Groutpix F Torch"; do
    fc-list : family | grep -qiF "$missing" ||
      echo "warning: $missing not visible to fontconfig; the render may fall back" >&2
  done

  echo "hicolor:"
  for size in "${HICOLOR_SIZES[@]}"; do
    local dir="$GTK_ICONS/${size}x${size}/apps"
    mkdir -p "$dir"
    render "$MASTER" "$size" "$dir/fm.plaat.gtk.png"
    printf '  %sx%s\n' "$size" "$size"
  done

  echo "named:"
  for name in "${!NAMED[@]}"; do
    render "$MASTER" "${NAMED[$name]}" "$BRAND/$name"
    printf '  %s (%s)\n' "$name" "${NAMED[$name]}"
  done

  # The wordmark keeps its aspect; height is what it is specified by.
  rsvg-convert --height=180 --background-color=none \
    "$WORDMARK" --output="$BRAND/favicon-wordmark-180.png"
  echo "  favicon-wordmark-180.png (h180)"

  # .ico carries several sizes in one file, which is the only thing it is
  # still needed for; ImageMagick is the one tool here that writes it.
  magick "$BRAND/favicon-32.png" \
    "$GTK_ICONS/16x16/apps/fm.plaat.gtk.png" \
    "$GTK_ICONS/48x48/apps/fm.plaat.gtk.png" \
    "$BRAND/favicon.ico"
  echo "  favicon.ico (16/32/48)"
}

main "$@"
