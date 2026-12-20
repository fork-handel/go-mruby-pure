{
  inputs = {
    nixpkgs.url = "github:NixOS/nixpkgs/a391f95d4557d685fd8e5dc0d4b1f9271aa2f342";

    cloudfs.url = "github:n-at-han-k/cloudfs";
    cloudfs.inputs.nixpkgs.follows = "nixpkgs";
  };

  outputs = { self, nixpkgs, cloudfs }:
    let
      systems = [ "x86_64-linux" "aarch64-linux" ];
      forAllSystems = nixpkgs.lib.genAttrs systems;

      mkEnv = system:
        let
          pkgs = nixpkgs.legacyPackages.${system};
          ruby = pkgs.ruby_4_0;

          # Prebuilt with PLAAT_FM_GTK=1 so the shell never rebuilds Expo.
          web = pkgs.runCommand "plaat-fm-web-gtk-1.0.0" {
            nativeBuildInputs = [ pkgs.xz ];
          } ''
            mkdir -p "$out"
            tar -xJf ${./vendor/plaat-fm-web-gtk.tar.xz} -C "$out"
          '';

          # ruby-gnome's glib2 exports the callback dispatch thread and GObject
          # helpers but does not expose them to Ruby; this extension does, and
          # installs a C verify_chain vfunc so pinned certificates work with
          # GIO's TLS database on Soup's worker threads.
          callbackDispatch = pkgs.stdenv.mkDerivation {
            pname = "plaat-fm-callback-dispatch";
            version = "1.0.0";
            src = ./ext;
            nativeBuildInputs = [ ruby pkgs.pkg-config ];
            buildInputs = [ pkgs.glib pkgs.glib.dev ];
            buildPhase = ''
              ruby extconf.rb
              make
            '';
            installPhase = ''
              mkdir -p $out/lib
              cp callback_dispatch.so $out/lib/
            '';
          };

          gemset = import ./gemset.nix;

          nativeGtkStack = with pkgs; [
            pkg-config
            gobject-introspection
            libsysprof-capture
            pcre2
            libselinux
          ];

          gtkStack = with pkgs; [
            libdatrie
            libthai
            fribidi
            libsepol
            glib
            gtk4
            libadwaita
            gdk-pixbuf
            pango
            cairo
            harfbuzz
            graphene
            at-spi2-core
            webkitgtk_6_0
            libsoup_3
            librest
            libxdmcp
            libxdmcp.dev
            libpthread-stubs
            util-linux
          ];

          gstPluginStack = with pkgs.gst_all_1; [
            gstreamer
            gst-plugins-base
            gst-plugins-good
            gst-plugins-bad
            gst-plugins-ugly
            gst-libav
            gst-plugins-rs
          ];

          # Typelibs live in each package's "out", but glib, pango, libdatrie,
          # libsepol and util-linux all default to "bin", which ships none - so
          # building this path from gtkStack silently omitted Pango, GLib and
          # friends. gobject-introspection carries cairo-1.0.typelib, which
          # Pango-1.0 and PangoCairo-1.0 both depend on.
          typelibStack = with pkgs; [
            glib
            gobject-introspection
            gdk-pixbuf
            pango
            harfbuzz
            graphene
            at-spi2-core
            gtk4
            libadwaita
            libsoup_3
            librest
            webkitgtk_6_0
            gcr_4
            libcloudproviders
          ];

          giTypelibPath =
            pkgs.lib.makeSearchPathOutput "out" "lib/girepository-1.0" typelibStack;
          # gstreamer's own first output is "bin", which ships no plugins, so
          # building this path from the default outputs left libgstcoreelements
          # off it - and WebKit's media pipeline then got NULL back from every
          # queue, capsfilter and typefind it tried to make.
          gstPluginPath =
            pkgs.lib.makeSearchPathOutput "out" "lib/gstreamer-1.0" gstPluginStack;

          oo7Platforms = {
            x86_64-linux = "0lpkr3pmyp2n744hp4wxmn3nad8y27wsfmgs982hi2hbq92a1bcs";
            aarch64-linux = "1pp4p5d621m9ry446cfcln5d35634fwvq6sja8fysxg40j0llcr2";
          };

          oo7Gem =
            let
              sha256 = oo7Platforms.${system} or (throw
                "oo7-rb publishes no precompiled gem for ${system}");
            in
            gemset.oo7-rb // {
              platform = system;
              source = gemset.oo7-rb.source // { inherit sha256; };
            };

          withGtkStack = attrs: {
            nativeBuildInputs = (attrs.nativeBuildInputs or [ ]) ++ nativeGtkStack;
            buildInputs = (attrs.buildInputs or [ ]) ++ gtkStack;
          };

          gems = pkgs.bundlerEnv {
            name = "plaat-fm-gems";
            ruby = ruby;
            gemfile = ./Gemfile;
            lockfile = ./Gemfile.lock;
            gemset = gemset // { oo7-rb = oo7Gem; };
            gemConfig = pkgs.defaultGemConfig // {
              gdk4 = withGtkStack;
              gsk4 = withGtkStack;
              gtk4 = withGtkStack;
              adwaita = withGtkStack;
              graphene1 = withGtkStack;
              cairo-gobject = withGtkStack;
              webkit-gtk = withGtkStack;
            };
          };

          commonShellEnv = /* bash */ ''
            export GI_TYPELIB_PATH="${giTypelibPath}"
            export GST_PLUGIN_SYSTEM_PATH_1_0="${gstPluginPath}"

            export RUBYLIB="${callbackDispatch}/lib''${RUBYLIB:+:$RUBYLIB}"

            export BUNDLE_FORCE_RUBY_PLATFORM=false
            export BUNDLE_GEMFILE="$PWD/Gemfile"
            export BUNDLE_FROZEN=false

            export GSETTINGS_SCHEMA_DIR="$PWD/data/glib-2.0/schemas"
            export PLAAT_FM_WEB_DIR="${web}"

            export PATH="$PWD/exe:$PATH"

            export LANG="''${LANG:-C.UTF-8}"
            export LC_ALL="''${LC_ALL:-$LANG}"
          '';
        in
        {
          inherit
            pkgs
            ruby
            gems
            web
            giTypelibPath
            gstPluginPath
            commonShellEnv
            callbackDispatch;
        };
    in
    {
      # The flatpak is built by flatpak-builder from data/flatpak/fm.plaat.app.yml,
      # exactly as it would be built by hand. Nix only supplies what the build
      # would otherwise download: flatpak-builder's cache is addressed by the
      # sha256 each source already declares, so fetchurl can fill it and the
      # build itself runs with --disable-download.
      packages = forAllSystems (system:
        let
          env = mkEnv system;
          pkgs = env.pkgs;

          manifest = ./data/flatpak/fm.plaat.app.yml;
          gemsModule = ./data/flatpak/gems.yml;

          # Read out of the manifests rather than repeated here, so a source
          # added to one cannot go unfetched.
          sourceList = pkgs.runCommand "fm.plaat.app-source-list.json"
            { nativeBuildInputs = [ pkgs.yq-go ]; } ''
            yq ea -o=json -I0 \
              '[.. | select(has("sha256")) | {"url": .url, "sha256": .sha256}] | flatten' \
              ${manifest} ${gemsModule} > $out
          '';

          sources = builtins.fromJSON (builtins.readFile sourceList);

          downloads = pkgs.runCommand "fm.plaat.app-flatpak-downloads" { }
            (pkgs.lib.concatMapStrings (source: ''
              mkdir -p "$out/downloads/${source.sha256}"
              cp ${pkgs.fetchurl { inherit (source) url sha256; }} \
                "$out/downloads/${source.sha256}/${baseNameOf source.url}"
            '') sources);

          # An ostree archive repo over HTTP is only static files, so the whole
          # runtime is fetchable once something writes down which files those
          # are; bin/flatpak-runtime-lock does that.
          runtimeLock = builtins.fromJSON (builtins.readFile ./data/flatpak/gnome-runtime-49.lock.json);

          # bin/flatpak-runtime-lock writes the architecture it ran on, and
          # data/flatpak/gems.yml pins that architecture's precompiled gems, so
          # building either anywhere else would quietly produce the wrong thing.
          flatpakArch = {
            x86_64-linux = "x86_64";
            aarch64-linux = "aarch64";
          }.${system} or (throw "no flatpak arch for ${system}");

          # A from-scratch delta keeps everything over 4MB out of its parts and
          # in "http fallback" entries, which apply-offline refuses to run with.
          # The lock carries those objects, so the refusal is what goes.
          ostree = pkgs.ostree.overrideAttrs (previous: {
            postPatch = (previous.postPatch or "") + ''
              substituteInPlace src/libostree/ostree-repo-static-delta-core.c \
                --replace-fail "if (g_variant_n_children (fallback) > 0)" "if (0)"
            '';
          });

          fetchRuntimeFile = file: pkgs.fetchurl {
            url = "${runtimeLock.remote}/${file.path}";
            inherit (file) sha256;
          };

          # Every file the lock names, laid out as the repo served it.
          runtimeFiles = pkgs.runCommand "gnome-runtime-${runtimeLock.branch}-files" { }
            (pkgs.lib.concatMapStrings
              # install, not cp: the two refs share some fallback objects, and a
              # fetchurl output is read-only, so the second copy of one would fail.
              (ref: pkgs.lib.concatMapStrings (file: ''
                install -Dm644 ${fetchRuntimeFile file} "$out/${file.path}"
              '') ref.files)
              (builtins.attrValues runtimeLock.refs));

          # A flatpak installation holding the runtime and the sdk, built from
          # those files alone: the delta supplies the small objects, the
          # fallbacks the large ones, and no network is touched.
          runtime = assert runtimeLock.arch == flatpakArch ||
            throw "data/flatpak/gnome-runtime-49.lock.json is for ${runtimeLock.arch}, not ${flatpakArch}: rerun bin/flatpak-runtime-lock there";
            pkgs.runCommand "gnome-runtime-${runtimeLock.branch}"
            { nativeBuildInputs = [ ostree pkgs.flatpak ]; } (''
              export HOME="$TMPDIR"
              mkdir -p "$out"

              ostree init --mode=archive --repo=repo
            '' + pkgs.lib.concatStrings (pkgs.lib.mapAttrsToList (name: ref: ''
              # The fallbacks are ordinary objects, so they go straight in.
              for object in ${runtimeFiles}/objects/*/*; do
                directory="repo/objects/$(basename "$(dirname "$object")")"
                mkdir -p "$directory"
                cp -n "$object" "$directory/" || true
              done

              cp -r ${runtimeFiles}/deltas/${builtins.substring 0 2 ref.delta} delta-${ref.commit}
              chmod -R u+w delta-${ref.commit}
              ostree static-delta apply-offline --repo=repo \
                "delta-${ref.commit}/${builtins.substring 2 64 ref.delta}"

              ostree refs --repo=repo --create="runtime/${name}" ${ref.commit}
            '') runtimeLock.refs) + ''
              ostree summary --repo=repo -u

              export FLATPAK_USER_DIR="$out"
              flatpak --user remote-add --no-gpg-verify local "file://$PWD/repo"
              flatpak --user install -y --no-deps --no-related local \
                ${pkgs.lib.concatStringsSep " " (builtins.attrNames runtimeLock.refs)}
              # --force because the refs that were just installed reference it; the path it points at does not survive the build anyway.
              flatpak --user remote-delete --force local
            '');
          # The official two commands, with nothing fetched: the sources come
          # from the cache fetchurl filled, the runtime and sdk from the
          # installation built above.
          flatpak = pkgs.runCommand "fm.plaat.app.flatpak"
            # appstream for appstreamcli, which flatpak-builder runs over the
            # metainfo the app module installs.
            { nativeBuildInputs = [ pkgs.flatpak-builder pkgs.flatpak ostree pkgs.appstream ]; } ''
              export HOME="$TMPDIR"
              export FLATPAK_USER_DIR="$TMPDIR/flatpak"

              cp -r ${runtime}/. "$FLATPAK_USER_DIR"
              chmod -R u+w "$FLATPAK_USER_DIR"

              cp -r ${self}/. source
              chmod -R u+w source

              cp -r ${downloads}/. "$TMPDIR/state"
              chmod -R u+w "$TMPDIR/state"

              cd source/data/flatpak

              # --disable-rofiles-fuse because flatpak-builder otherwise makes
              # /app read-only through rofiles-fuse, and the build sandbox has
              # no /dev/fuse to spawn it with.
              flatpak-builder --disable-download --disable-updates --force-clean \
                --disable-rofiles-fuse \
                --state-dir="$TMPDIR/state" --repo="$TMPDIR/repo" \
                "$TMPDIR/build" fm.plaat.app.yml

              mkdir -p "$out"
              flatpak build-bundle "$TMPDIR/repo" "$out/fm.plaat.app.flatpak" fm.plaat.app \
                --runtime-repo=https://dl.flathub.org/repo/flathub.flatpakrepo
            '';
          # Each packaging path keeps to its own file so they cannot be crossed
          # by accident. The AppImage is built from the .deb, so it is handed
          # that rather than reaching across for it.
          debian = import ./debian.nix { inherit pkgs self system; };
          fedora = import ./fedora.nix { inherit pkgs self system; };
          appimage = import ./appimage.nix { inherit pkgs debian; };

          source = pkgs.runCommand "plaat-fm-linux-0.1.0-source"
            { nativeBuildInputs = [ pkgs.gnutar pkgs.xz ]; }
            ''
              work="$TMPDIR/root/plaat-fm-linux-0.1.0"
              mkdir -p "$work"

              cp -r ${self}/. "$work/"
              chmod -R u+w "$work"
              rm -rf "$work/.git" "$work/result" "$work/result-"*

              mkdir -p "$work/data/web"
              tar -xJf ${self}/vendor/plaat-fm-web-gtk.tar.xz -C "$work/data/web"

              mkdir -p "$out"
              tar -C "$TMPDIR/root" -cJf "$out/plaat-fm-linux-0.1.0-source.tar.xz" "plaat-fm-linux-0.1.0"
            '';

          plaat-fm = pkgs.stdenv.mkDerivation {
            pname = "plaat-fm";
            version = "0.1.0";
            src = self;

            nativeBuildInputs = [ pkgs.makeWrapper pkgs.gettext pkgs.glib pkgs.gnutar pkgs.xz ];
            buildInputs = [ env.gems env.gems.wrappedRuby ];

            dontConfigure = true;
            dontBuild = true;

            installPhase = ''
              runHook preInstall

              app="$out/share/plaat-fm"
              mkdir -p "$app" "$out/bin"

              cp -r . "$app/"
              chmod -R u+w "$app"
              rm -rf "$app/.git" "$app/result" "$app"/result-*

              mkdir -p "$app/data/web"
              tar -xJf ${self}/vendor/plaat-fm-web-gtk.tar.xz -C "$app/data/web"

              mkdir -p "$app/locale"
              if [ -f "$app/po/LINGUAS" ]; then
                while IFS= read -r lang || [ -n "$lang" ]; do
                  lang="''${lang%%#*}"
                  lang="$(echo "$lang" | tr -d '[:space:]')"
                  [ -z "$lang" ] && continue
                  po="$app/po/$lang.po"
                  [ -f "$po" ] || continue
                  mo_dir="$app/locale/$lang/LC_MESSAGES"
                  mkdir -p "$mo_dir"
                  msgfmt "$po" -o "$mo_dir/fm.plaat.app.mo"
                done < "$app/po/LINGUAS"
              fi

              glib-compile-schemas "$app/data/glib-2.0/schemas"

              install -Dm644 data/applications/fm.plaat.app.desktop \
                "$out/share/applications/fm.plaat.app.desktop"
              substituteInPlace "$out/share/applications/fm.plaat.app.desktop" \
                --replace-fail "Exec=plaat.fm" "Exec=$out/bin/plaat.fm"

              install -Dm644 data/applications/plaat-fm-autostart.desktop \
                "$out/share/applications/plaat-fm-autostart.desktop"
              substituteInPlace "$out/share/applications/plaat-fm-autostart.desktop" \
                --replace-fail "Exec=plaat.fm" "Exec=$out/bin/plaat.fm"

              install -Dm644 data/fm.plaat.app.png \
                "$out/share/icons/hicolor/512x512/apps/fm.plaat.app.png"

              install -Dm644 data/dbus-1/services/fm.plaat.app.service \
                "$out/share/dbus-1/services/fm.plaat.app.service"
              substituteInPlace "$out/share/dbus-1/services/fm.plaat.app.service" \
                --replace-fail "Exec=plaat.fm" "Exec=$out/bin/plaat.fm"

              install -Dm644 data/metainfo/fm.plaat.app.metainfo.xml \
                "$out/share/metainfo/fm.plaat.app.metainfo.xml"
              install -Dm644 data/glib-2.0/schemas/fm.plaat.app.gschema.xml \
                "$out/share/glib-2.0/schemas/fm.plaat.app.gschema.xml"
              glib-compile-schemas "$out/share/glib-2.0/schemas"

              makeWrapper ${env.gems.wrappedRuby}/bin/ruby "$out/bin/plaat-fm" \
                --add-flags "$app/exe/plaat.fm" \
                --set GI_TYPELIB_PATH "${env.giTypelibPath}" \
                --set GST_PLUGIN_SYSTEM_PATH_1_0 "${env.gstPluginPath}" \
                --prefix RUBYLIB : "${env.callbackDispatch}/lib:$app/lib:$app" \
                --set GSETTINGS_SCHEMA_DIR "$app/data/glib-2.0/schemas" \
                --set PLAAT_FM_WEB_DIR "$app/data/web" \
                --set PLAAT_FM_LOCALEDIR "$app/locale" \
                --set PLAAT_FM_DATA_DIR "$out/share" \
                --set-default LANG "C.UTF-8" \
                --set-default LC_ALL "C.UTF-8"

              ln -s plaat-fm "$out/bin/plaat.fm"

              runHook postInstall
            '';
          };
        in
        {
          inherit downloads runtime runtimeFiles flatpak source plaat-fm;
          inherit (env) web;
          inherit (debian) deb debGems;
          inherit (fedora) rpm rpmGems;
          inherit (appimage) appimage appDir;
          default = flatpak;
          source-list = sourceList;
          ostree-patched = ostree;
        });

      devShells = forAllSystems (system:
        let
          env = mkEnv system;
        in
        {
          default = env.pkgs.mkShell {
            packages = [
              env.pkgs.bundix
              cloudfs.packages.${system}.default
              # bin/flatpak-runtime-lock reads an ostree static delta superblock,
              # which is a GVariant; ruby's glib2 exposes no byte constructor for one.
              env.pkgs.python3Packages.pygobject3
              env.pkgs.flatpak
              env.pkgs.yq-go
              env.pkgs.xvfb-run
              env.pkgs.glib
              env.pkgs.glib.dev
              env.pkgs.gtk4.dev
            ];

            nativeBuildInputs = [ env.pkgs.pkg-config ];

            buildInputs = [ env.gems env.gems.wrappedRuby ];

            shellHook = /* bash */ ''
              ${env.commonShellEnv}
            '';
          };
        });

      checks = forAllSystems (system:
        let
          env = mkEnv system;
        in
        {
          # The RPM's %check caught an invalid metainfo icon that the .deb and
          # the flatpak had shipped in silence, so the metadata every package
          # installs is validated here, once, rather than per package.
          packaging = env.pkgs.runCommand "plaat-fm-linux-packaging"
            {
              nativeBuildInputs = [ env.pkgs.desktop-file-utils env.pkgs.appstream ];
            } ''
              desktop-file-validate ${./data/applications/fm.plaat.app.desktop}
              desktop-file-validate ${./data/applications/plaat-fm-autostart.desktop}
              appstreamcli validate --no-net ${./data/metainfo/fm.plaat.app.metainfo.xml}

              touch "$out"
            '';

          rubocop = env.pkgs.runCommand "plaat-fm-linux-rubocop" {
            nativeBuildInputs = [ env.gems env.gems.wrappedRuby env.pkgs.git ];
          } /* bash */ ''
            cp -r ${self}/. .
            chmod -R u+w .

            ${env.commonShellEnv}
            export HOME="$TMPDIR"
            export XDG_CACHE_HOME="$TMPDIR/cache"

            bundle exec rubocop

            touch "$out"
          '';

          test = env.pkgs.runCommand "plaat-fm-linux-test" {
            nativeBuildInputs = [ env.gems env.gems.wrappedRuby env.pkgs.glib ];
          } /* bash */ ''
            cp -r ${self}/. .
            chmod -R u+w .

            ${env.commonShellEnv}
            export HOME="$TMPDIR"
            export XDG_CACHE_HOME="$TMPDIR/cache"

            bundle exec sus test/shared test/i18n_consistency_test.rb

            touch "$out"
          '';

          test-ui = env.pkgs.runCommand "plaat-fm-linux-test-ui" {
            nativeBuildInputs = [
              env.gems
              env.gems.wrappedRuby
              env.pkgs.xvfb-run
              env.pkgs.glib
            ];
          } /* bash */ ''
            cp -r ${self}/. .
            chmod -R u+w .

            ${env.commonShellEnv}
            export HOME="$TMPDIR"
            export XDG_CACHE_HOME="$TMPDIR/cache"

            export PLAAT_FM_UI_TEST=1
            export PLAAT_FM_UI_HARNESS=1

            env -u DISPLAY -u WAYLAND_DISPLAY -u AT_SPI_BUS_ADDRESS \
              GDK_BACKEND=x11 GTK_A11Y=none NO_AT_BRIDGE=1 \
              xvfb-run -a bundle exec sus test/ui

            touch "$out"
          '';
        });
    };
}
