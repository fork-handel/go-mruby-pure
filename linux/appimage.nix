# The AppImage.
#
# Kept apart from the flatpak and the .deb on purpose, though it is built from
# the .deb: the packages that .deb only depends on have to be inside this one,
# because an AppImage carries everything the host is not guaranteed to have.
#
# There is no appimagetool here. An AppImage is a runtime with a squashfs
# filesystem appended to it -- "a file system image is built from such a
# directory, to which a runtime is prepended", per the AppDir specification --
# and the published runtime already carries the type 2 magic (41 49 02 at
# offset 8), so cat and mksquashfs are the whole tool.
{ pkgs, debian }:

let
  # The dated tag rather than "continuous", which is rebuilt in place.
  runtime = pkgs.fetchurl {
    url = "https://github.com/AppImage/type2-runtime/releases/download/20251108/runtime-x86_64";
    sha256 = "2fca8b443c92510f1483a883f60061ad09b46b978b2631c807cd873a47ec260d";
  };

  # Everything our .deb declares as a dependency, resolved transitively against
  # the same pinned index the .deb's build image uses, so the two agree on
  # versions. ruby is in here too: an AppImage cannot ask the host for it.
  # debClosureGenerator writes a nix expression naming every .deb in the
  # closure; importing it with fetchurl is what turns that into the files, the
  # same way makeImageFromDebDist consumes it. It emits one list per package,
  # so the result is a list of lists.
  closure = builtins.concatLists (import
    (pkgs.vmTools.debClosureGenerator {
      name = "fm.plaat.app-appimage-closure";
      packages = debian.runtimePackages;
      inherit (debian) packagesLists urlPrefix;
    })
    { inherit (pkgs) fetchurl; });

  appRun = pkgs.writeScript "AppRun" ''
    #!/bin/sh
    # The AppDir is mounted at a different path every run, so every path the
    # app needs is derived from where this script was found.
    set -eu
    HERE="$(dirname "$(readlink -f "$0")")"

    export PATH="$HERE/usr/bin:''${PATH:-}"
    export LD_LIBRARY_PATH="$HERE/usr/lib/x86_64-linux-gnu:$HERE/usr/lib''${LD_LIBRARY_PATH:+:$LD_LIBRARY_PATH}"
    export GI_TYPELIB_PATH="$HERE/usr/lib/x86_64-linux-gnu/girepository-1.0''${GI_TYPELIB_PATH:+:$GI_TYPELIB_PATH}"
    export XDG_DATA_DIRS="$HERE/usr/share:''${XDG_DATA_DIRS:-/usr/local/share:/usr/share}"
    export GSETTINGS_SCHEMA_DIR="$HERE/usr/share/glib-2.0/schemas"
    export GDK_PIXBUF_MODULE_FILE="$HERE/usr/lib/x86_64-linux-gnu/gdk-pixbuf-2.0/2.10.0/loaders.cache"

    export GEM_HOME="$HERE/usr/lib/plaat.fm/gems"
    export GEM_PATH="$GEM_HOME"
    export RUBYLIB="$HERE/usr/lib/plaat.fm/lib:$HERE/usr/lib/plaat.fm''${RUBYLIB:+:$RUBYLIB}"
    export PLAAT_FM_LOCALEDIR="$HERE/usr/lib/plaat.fm/locale"

    exec "$HERE/usr/bin/ruby" "$HERE/usr/lib/plaat.fm/exe/plaat.fm" "$@"
  '';

  appDir = pkgs.runCommand "fm.plaat.app.AppDir"
    {
      nativeBuildInputs = [ pkgs.dpkg pkgs.glib pkgs.gdk-pixbuf ];
    } ''
      mkdir -p "$out"

      # The dependencies first, then ours over the top, so our files win.
      #
      # Piped through tar rather than dpkg-deb -x for --no-same-permissions:
      # util-linux comes in transitively and carries setuid mount and umount,
      # which the build sandbox cannot chmod. An AppImage runs off a read-only
      # squashfs, so a setuid bit would do nothing there anyway.
      for archive in ${pkgs.lib.concatMapStringsSep " " toString closure} ${debian.deb}/*.deb; do
        dpkg-deb --fsys-tarfile "$archive" \
          | tar -x --no-same-owner --no-same-permissions -C "$out"
      done

      # Debian's ruby is a wrapper naming an interpreter by absolute path, which
      # resolves to the host's outside the AppDir, so the real one is linked over it.
      ln -sf ruby3.3 "$out/usr/bin/ruby"

      # The four entries an AppDir is required to have at its root.
      install -m755 ${appRun} "$out/AppRun"
      ln -s usr/share/applications/fm.plaat.app.desktop "$out/fm.plaat.app.desktop"
      ln -s usr/share/icons/hicolor/512x512/apps/fm.plaat.app.png "$out/fm.plaat.app.png"
      cp "$out/usr/share/icons/hicolor/512x512/apps/fm.plaat.app.png" "$out/.DirIcon"

      # The .deb leaves this to its postinst, which never runs here.
      glib-compile-schemas "$out/usr/share/glib-2.0/schemas"

      # Only if the closure actually brought the loaders in; gtk4 pulls
      # gdk-pixbuf for the library, not necessarily for any loader module.
      loaders="$out/usr/lib/x86_64-linux-gnu/gdk-pixbuf-2.0/2.10.0/loaders"
      if [ -d "$loaders" ]; then
        GDK_PIXBUF_MODULEDIR="$loaders" gdk-pixbuf-query-loaders \
          > "$loaders.cache"
      fi
    '';
in
{
  inherit appDir;

  appimage = pkgs.runCommand "fm.plaat.app.AppImage"
    {
      nativeBuildInputs = [ pkgs.squashfsTools ];
    } ''
      mkdir -p "$out"

      # -noappend so nothing is added to an existing image, -root-owned because
      # the build user must not end up owning files inside it, and zstd because
      # the runtime's squashfuse reads it and it is smaller than gzip.
      mksquashfs ${appDir} filesystem.squashfs \
        -noappend -root-owned -no-xattrs -comp zstd -Xcompression-level 19

      cat ${runtime} filesystem.squashfs > "$out/fm.plaat.app-x86_64.AppImage"
      chmod +x "$out/fm.plaat.app-x86_64.AppImage"
    '';
}
