# The RPM.
#
# Kept apart from the .deb and the flatpak on purpose: the division is the same
# as the .deb's -- ruby and the GNOME stack from the distribution, the gems from
# us -- but every version and every package name in here is Fedora's.
#
# Fedora ships each typelib inside the library package that owns it, so there is
# nothing here like Debian's gir1.2-* requires; data/fedora/plaat.fm.spec names
# only the libraries.
{ pkgs, self, system }:

let
  # Resolved against Fedora's ruby series rather than Debian's or nix's: Fedora
  # 43 ships 3.4, trixie ships 3.3, and this flake builds against 4.0.
  rpmLock = builtins.fromJSON (builtins.readFile ./data/fedora/gems.lock.json);

  # bin/distro-gems writes the platform it resolved for, and the image below is
  # an x86_64 one, so building this anywhere else would quietly produce the
  # wrong thing.
  checked = x:
    assert rpmLock.platform == system ||
      throw "data/fedora/gems.lock.json is for ${rpmLock.platform}, not ${system}: rerun bin/distro-gems fedora there";
    x;

  rpmGems = pkgs.runCommand "plaat-fm-rpm-gems" { }
    (pkgs.lib.concatMapStrings (gem: ''
      install -Dm644 ${pkgs.fetchurl {
        url = "https://rubygems.org/downloads/${gem.file}";
        inherit (gem) sha256;
      }} "$out/${gem.file}"
    '') rpmLock.gems);

  # The spec carries BuildRequires, but the image is assembled rather than
  # resolved from them, so what rpmbuild needs has to be installed up front.
  rpmBuildPackages = [
    "rpm-build"
    "ruby"
    "ruby-devel"

    # rpmClosureGenerator does not parse rich dependencies, so the providers of
    # the two the image needs are named here or rpm refuses the install:
    #   (rubygem(io-console) >= 0.5 with rubygem(io-console) < 1)  <- ruby-default-gems
    #   (python3-setuptools if python3 >= 3.12)                    <- gobject-introspection-devel
    "rubygem-io-console"
    "python3-setuptools"
    "gcc"
    "gcc-c++"
    "make"
    "pkgconf-pkg-config"
    "glib2-devel"
    "gobject-introspection-devel"
    "cairo-devel"
    "cairo-gobject-devel"
    "atk-devel"
    "pango-devel"
    "gdk-pixbuf2-devel"
    "graphene-devel"
    "gtk4-devel"
    "libadwaita-devel"
    "libsoup3-devel"
    "rest-devel"
    "libcloudproviders-devel"
    "libsecret-devel"
    "gcr-devel"
    "webkitgtk6.0-devel"
    "sqlite-devel"
    "desktop-file-utils"
    "libappstream-glib"
  ];

  rpm = pkgs.vmTools.runInLinuxImage (pkgs.stdenv.mkDerivation {
    name = "plaat.fm-rpm";
    version = "0.1.0";
    src = self;

    diskImage = pkgs.vmTools.diskImageFuns.fedora43x86_64 {
      extraPackages = rpmBuildPackages;
      size = 8192;
    };
    diskImageFormat = "qcow2";
    memSize = 2048;

    buildCommand = ''
      export HOME="$TMPDIR/home"
      mkdir -p "$HOME"

      # rpmbuild reads the tree out of SOURCES, so the whole checkout goes
      # there rather than being handed over as a tarball to unpack.
      sources="$TMPDIR/rpmbuild/SOURCES"
      mkdir -p "$TMPDIR/rpmbuild"/{SPECS,BUILD,BUILDROOT,RPMS,SRPMS} "$sources"
      cp -r ${self}/. "$sources"
      chmod -R u+w "$sources"

      cp ${rpmGems}/*.gem "$sources"

      # The order bin/distro-gems sorted the lock into, which %install reads:
      # --force skips the resolution that would reach for the network, and a
      # ruby-gnome extconf calls add_depend_package for what it builds against.
      cat > "$sources/gem-order" <<'ORDER'
      ${pkgs.lib.concatMapStringsSep "\n      " (gem: gem.file) rpmLock.gems}
      ORDER
      sed -i 's/^      //' "$sources/gem-order"

      rpmbuild -bb \
        --define "_topdir $TMPDIR/rpmbuild" \
        --define "_sourcedir $sources" \
        "$sources/data/fedora/plaat.fm.spec"

      mkdir -p "$out"
      cp "$TMPDIR/rpmbuild"/RPMS/*/*.rpm "$out/"
    '';
  });
in
{
  rpm = checked rpm;
  rpmGems = checked rpmGems;
}
