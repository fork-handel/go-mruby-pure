{ lib
, stdenv
, callPackage
, pnpm_11
, nodejs_24
, expo-icons-papyrus
# The GTK shell draws the header in its own Adwaita HeaderBar, so its bundle is
# built with PLAAT_FM_GTK=1 and metro.config.js resolves the `*.gtk.tsx`
# variants over the web ones.
, gtk ? false
}:

let
  pnpm = pnpm_11.override { nodejs = nodejs_24; };
in
stdenv.mkDerivation (finalAttrs: {
  pname = if gtk then "plaat-fm-web-gtk" else "plaat-fm-web";
  version = "1.0.0";

  # Only what the web export itself reads. The ruby shell is deliberately
  # absent: changing it must not rebuild expo.
  src = lib.fileset.toSource {
    root = ../../..;
    fileset = lib.fileset.unions [
      ../../../index.js
      # index.js only registers the root; the App component lives here.
      ../../../App.js
      # index.js imports it first; a no-op outside a dev browser.
      ../../../reactDevtools.js
      ../../../babel.config.js
      # tsconfig.json extends it, and the `@/` and `@modules/` aliases live here.
      ../../../tsconfig.base.json
      ../../../package.json
      ../../../pnpm-lock.yaml
      # The workspace packages (@plaatfm/ui, @plaatfm/core, the preview
      # extensions): package.json `workspace:*` deps, and the sources Metro
      # bundles. expo-icons-papyrus is generated from its own flake input and
      # copied in below, so it is left out here.
      (lib.fileset.difference ../../../packages ../../../packages/expo-icons-papyrus)
      # Turns @plaat-fm/lucide-icons into assets/lucideGlyphMap.ts (see configurePhase).
      ../../../hack/generate-lucide-glyph-map.mjs
      # patchedDependencies names these, and the frozen-lockfile install
      # applies them -- absent, pnpm fails before it compiles a line.
      ../../../patches
      ../../../pnpm-workspace.yaml
      ../../../app.json
      ../../../metro.config.js
      ../../../tsconfig.json
      ../../../assets
      ../../../modules
      ../../../src
      # app.json names ./plugins/withMinimalWindowing, and getConfig resolves
      # config plugins during the export -- absent, the build dies before it
      # compiles a line.
      ../../../plugins
      # Copied into dist/ by the export: the silent-renew landing page and the
      # token timer worker (src/auth/renew.web.ts, src/auth/tokenTimer.web.ts).
      ../../../public
      # ChooserView shows the shell's wordmark; the rest of the ruby shell is
      # deliberately excluded, so name the one asset the export reads.
      ../../../linux/data/plaatfm-logo.png
    ];
  };

  nativeBuildInputs = [ nodejs_24 pnpm ];

  # Every package is its own fetchurl keyed by the lockfile's own integrity
  # hash, so there is no aggregate hash to maintain and a single dependency
  # change refetches a single tarball.
  pnpmLock = callPackage ../pnpm-lock.nix { } ../../../pnpm-lock.yaml;

  env = {
    CI = "1";
    EXPO_NO_TELEMETRY = "1";
    npm_config_manage_package_manager_versions = "false";
  } // lib.optionalAttrs gtk { PLAAT_FM_GTK = "1"; }
  # Served by the server it signs in to, so "Sign in" skips the server screen
  # (src/utils/origin_server.web.ts). Not the GTK bundle: the shell serves it
  # from its own plaat.fm:// origin.
  // lib.optionalAttrs (!gtk) { EXPO_PUBLIC_SERVER_IS_ORIGIN = "1"; };

  configurePhase = ''
    runHook preConfigure

    cp --no-preserve=mode $pnpmLock pnpm-lock.yaml
    export HOME=$TMPDIR

    # The `workspace:*` expo-icons-papyrus dependency in package.json; it is
    # excluded from the packages/ in the filtered src above. Copied rather than symlinked:
    # Metro resolves a link to its real path, and the store path has no
    # node_modules above it to find react-native-svg and uniwind in.
    mkdir -p packages
    cp -r --no-preserve=mode ${expo-icons-papyrus} packages/expo-icons-papyrus

    pnpm install --offline --ignore-scripts --frozen-lockfile --trust-lockfile --store-dir "$TMPDIR/pnpm-store"
    patchShebangs node_modules/{*,.*}

    # Gitignored, so absent from the source above: the font and glyph map that
    # packages/ui/LucideIcon.ts imports, made from @plaat-fm/lucide-icons the
    # way the ci/import-lucide-icon steps do.
    cp --no-preserve=mode node_modules/@plaat-fm/lucide-icons/font/lucide-icons.ttf assets/fonts/
    node hack/generate-lucide-glyph-map.mjs

    runHook postConfigure
  '';

  buildPhase = ''
    runHook preBuild
    pnpm exec expo export -p web --output-dir dist
    runHook postBuild
  '';

  installPhase = ''
    runHook preInstall
    cp -r dist $out
    runHook postInstall
  '';

  meta = {
    description = "plaat.fm expo web export, served by the desktop shells";
    platforms = lib.platforms.all;
  };
})
