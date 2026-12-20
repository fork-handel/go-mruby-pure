# The Debian package.
#
# Kept apart from the flatpak on purpose: the two share nothing but the source
# tree, and every version in here is Debian's rather than ours.
{ pkgs, self, system }:

let
  # The .deb takes ruby and the GNOME stack from Debian and the gems from us:
  # data/debian/gems.lock.json is resolved against Debian's ruby series rather
  # than reusing gemset.nix, which is for ruby 4.0.
  debLock = builtins.fromJSON (builtins.readFile ./data/debian/gems.lock.json);

  # bin/deb-gems writes the platform it resolved for, and the image below is an
  # amd64 one, so building this anywhere else would quietly produce the wrong thing.
  checked = x:
    assert debLock.platform == system ||
      throw "data/debian/gems.lock.json is for ${debLock.platform}, not ${system}: rerun bin/deb-gems there";
    x;

  debGems = pkgs.runCommand "plaat-fm-deb-gems" { }
    (pkgs.lib.concatMapStrings (gem: ''
      install -Dm644 ${pkgs.fetchurl {
        url = "https://rubygems.org/downloads/${gem.file}";
        inherit (gem) sha256;
      }} "$out/${gem.file}"
    '') debLock.gems);

  # Build dependencies only. Not one ruby-* package: the gems are ours.
  debBuildPackages = [
    "ruby"
    "ruby-dev"
    # Every -dev package a ruby-gnome extconf looks for with pkg-config.
    # A missing one does not fail there: native-package-installer reaches
    # for apt-get, which has no network in the build, and fails then.
    "libglib2.0-dev"
    "libgirepository1.0-dev"
    "libcairo2-dev"
    "libatk1.0-dev"
    "libpango1.0-dev"
    "libgdk-pixbuf-2.0-dev"
    "libgraphene-1.0-dev"
    "libgtk-4-dev"
    "libadwaita-1-dev"
    "libsoup-3.0-dev"
    "librest-dev"
    "libcloudproviders-dev"
    "libsecret-1-dev"
    "libgcr-4-dev"
    "libwebkitgtk-6.0-dev"
    "libsqlite3-dev"
  ];

  # What the installed package needs, which is the runtime half of the
  # same stack plus every typelib the gems look up by namespace.
  urlPrefix = "https://deb.debian.org/debian";

  # Pinned so resolution is reproducible, and the same index the Depends
  # versions below were read out of. Re-pin when trixie has a point release.
  packagesLists = [
    (pkgs.fetchurl {
      url = "https://deb.debian.org/debian/dists/trixie/main/binary-amd64/Packages.gz";
      sha256 = "118ayh4732i9i7qvpqscpqn9ac95p4j0fdj90knjb0lfl2n3mhj2";
    })
  ];

  debDepends = [
    "ruby (>= 1:3.3)"
    "libgtk-4-1 (>= 4.18.6)"
    "gir1.2-gtk-4.0"
    "libadwaita-1-0 (>= 1.7.6)"
    "gir1.2-adw-1"
    "libsoup-3.0-0 (>= 3.6.5)"
    "gir1.2-soup-3.0"
    "librest-1.0-0 (>= 0.9.1)"
    "gir1.2-rest-1.0"
    "libcloudproviders0 (>= 0.3.6)"
    "gir1.2-cloudproviders-0.3.0"
    "libsecret-1-0"
    "gir1.2-secret-1"
    "gir1.2-gcr-4"
    "libwebkitgtk-6.0-4 (>= 2.52.6)"
    "gir1.2-webkit-6.0"
    "gir1.2-glib-2.0"
  ];

  deb = pkgs.vmTools.runInLinuxImage (pkgs.stdenv.mkDerivation {
    name = "plaat.fm-deb";
    version = "0.1.0";
    src = self;

    # diskImageFuns merges this over the distro spec, so urlPrefix and
    # packagesLists replace nixpkgs'. Its own pair points at
    # snapshot.debian.org, which is where every .deb then comes from and
    # which is too often unreachable to build against.
    diskImage = pkgs.vmTools.diskImageFuns.debian13x86_64 {
      inherit urlPrefix packagesLists;
      extraPackages = debBuildPackages;
      size = 8192;
    };
    diskImageFormat = "qcow2";
    memSize = 2048;

    buildCommand = ''
      staging="$TMPDIR/plaat.fm"
      mkdir -p "$staging/DEBIAN" "$staging/usr/bin" "$staging/usr/lib/plaat.fm"

      cp -r ${self}/. source
      chmod -R u+w source
      cd source

      # Debian's ruby builds every C extension here, against Debian's
      # own headers, so nothing from the nix store is linked into them.
      #
      # GEM_HOME rather than --install-dir, because every ruby-gnome
      # extconf requires mkmf-gnome, which ships inside the glib2 gem:
      # the target has to be on the load path, not just the install
      # destination. --force skips dependency resolution, which would
      # otherwise reach for the network, so glib2 and the two gems its
      # own extconf wants go in first rather than alphabetically.
      export GEM_HOME="$staging/usr/lib/plaat.fm/gems"
      export GEM_PATH="$GEM_HOME"

      # Named in the lock's order, not globbed: bin/deb-gems sorts the
      # lock's own dependency graph topologically, because --force skips
      # the resolution that would otherwise reach for the network, and
      # a ruby-gnome extconf calls add_depend_package for the gems it
      # builds against.
      gem install --local --force --no-document \
        ${pkgs.lib.concatMapStringsSep " \\\n                "
  (gem: "${debGems}/${gem.file}") debLock.gems}

      # Shipping these would be 18MB of .gem copies and 13MB of C sources for
      # extensions that are already built. Only the gem's own ext/ goes: a path
      # like lib/json/ext/generator.so is the library, not a build directory.
      rm -rf "$GEM_HOME/cache"
      find "$GEM_HOME/gems" -mindepth 2 -maxdepth 2 -type d -name ext -exec rm -rf {} +
      find "$GEM_HOME" \( -name mkmf.log -o -name gem_make.out \) -delete

      ( cd ext && ruby extconf.rb && make )
      install -Dm755 ext/callback_dispatch.so "$staging/usr/lib/plaat.fm/callback_dispatch.so"

      cp -r lib exe core_ext data "$staging/usr/lib/plaat.fm/"
      install -Dm755 data/debian/launcher.sh "$staging/usr/bin/plaat.fm"

      install -Dm644 data/applications/fm.plaat.app.desktop \
        "$staging/usr/share/applications/fm.plaat.app.desktop"
      install -Dm644 data/applications/plaat-fm-autostart.desktop \
        "$staging/usr/share/applications/plaat-fm-autostart.desktop"
      install -Dm644 data/metainfo/fm.plaat.app.metainfo.xml \
        "$staging/usr/share/metainfo/fm.plaat.app.metainfo.xml"
      install -Dm644 data/fm.plaat.app.png \
        "$staging/usr/share/icons/hicolor/512x512/apps/fm.plaat.app.png"
      install -Dm644 data/dbus-1/services/fm.plaat.app.service \
        "$staging/usr/share/dbus-1/services/fm.plaat.app.service"
      install -Dm644 data/glib-2.0/schemas/fm.plaat.app.gschema.xml \
        "$staging/usr/share/glib-2.0/schemas/fm.plaat.app.gschema.xml"

      cat > "$staging/DEBIAN/control" <<EOF
      Package: plaat.fm
      Version: $version
      Architecture: amd64
      Maintainer: Nathan Kidd <nathankidd@hey.com>
      Section: net
      Priority: optional
      Depends: ${pkgs.lib.concatStringsSep ", " debDepends}
      Description: plaat.fm
       A desktop client for OpenCloud. It keeps the accounts you sign into,
       puts each one in the file manager's sidebar, and opens their files in tabs.
      EOF
      sed -i 's/^              //' "$staging/DEBIAN/control"

      cat > "$staging/DEBIAN/postinst" <<'EOF'
      #!/bin/sh
      set -e
      glib-compile-schemas /usr/share/glib-2.0/schemas || true
      EOF
      sed -i 's/^              //' "$staging/DEBIAN/postinst"
      chmod 755 "$staging/DEBIAN/postinst"

      mkdir -p "$out"
      dpkg-deb --build "$staging" "$out/plaat.fm_''${version}_amd64.deb"
    '';
  });
in
{
  deb = checked deb;
  debGems = checked debGems;

  inherit urlPrefix packagesLists;

  # What the .deb asks the host for. An AppImage has no host to ask, so it
  # resolves this same list into itself.
  runtimePackages = map (depend: builtins.head (builtins.split " " depend)) debDepends;
}
