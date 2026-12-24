{
  perSystem =
    { pkgs, lib, ... }:
    let
      name = "app-store2";
      deno = pkgs.deno;
      depsHash = import ./deps-hash.nix;
      regenerateHashes = builtins.getEnv "APP_STORE_DEPS_HASH_FAKE" == "1";

      env = ''
        export PORT="''${PORT:-18003}"
        export BASE_URL="''${BASE_URL:-https://store2.localhost}"
      '';

      src = lib.cleanSourceWith {
        src = ../..;
        filter = path: type:
          lib.cleanSourceFilter path type
          && baseNameOf path != "node_modules"
          && baseNameOf path != "dist";
      };

      denoDeps = pkgs.stdenvNoCC.mkDerivation {
        name = "${name}-deps";
        src = lib.cleanSourceWith {
          src = ./.;
          filter = path: type: lib.cleanSourceFilter path type && baseNameOf path != "node_modules";
        };
        nativeBuildInputs = [
          deno
          pkgs.cacert
        ];
        dontConfigure = true;
        buildPhase = ''
          export DENO_DIR=$out
          deno install --frozen
        '';
        installPhase = ''
          find $out -maxdepth 1 -type f -delete
          rm -rf $out/gen $out/location_data
          find $out/npm -name registry.json -delete
          [ ! -d $out/remote ] || find $out/remote -name '*.metadata.json' -delete
          [ ! -d $out/remote ] || find $out/remote -name meta.json -delete
        '';
        dontFixup = true;
        outputHashMode = "recursive";
        outputHashAlgo = "sha256";
        outputHash = if regenerateHashes then lib.fakeHash else depsHash.denoDepsHash;
      };

      lucideIcons = pkgs.fetchFromGitHub {
        owner = "plaat-fm";
        repo = "lucide-icons";
        rev = "1957e85c6fcff28b9c49828f924686c51197aa12";
        hash = "sha256-oM31LeKgvaey4UZFG4clyT5WCaXRHjNZzWYPKP95Jjo=";
      };

      app = pkgs.stdenvNoCC.mkDerivation {
        inherit name src;
        nativeBuildInputs = [ deno ];
        dontConfigure = true;
        buildPhase = ''
          export HOME="$TMPDIR"
          export DENO_DIR="$TMPDIR/deno"
          export CI=1 EXPO_NO_TELEMETRY=1
          cp -r ${denoDeps} "$DENO_DIR"
          chmod -R u+w "$DENO_DIR"
          mkdir -p assets/fonts node_modules/@plaat-fm
          cp --no-preserve=mode ${lucideIcons}/font/lucide-icons.ttf assets/fonts/
          ln -sfn ${lucideIcons} node_modules/@plaat-fm/lucide-icons
          deno run -A hack/generate-lucide-glyph-map.mjs
          cd "packages/${name}"
          mkdir -p node_modules
          ln -sfn "$PWD/node_modules" ../ui/node_modules
          deno task build
        '';
        installPhase = ''
          mkdir -p "$out"
          cp -r dist src public deno.json package.json app.json "$out/"
        '';
        dontFixup = true;
      };

      pkg = pkgs.writeShellApplication {
        inherit name;
        runtimeInputs = [ deno ];
        text = ''
          ${env}
          cd "${app}"
          exec deno run -A --node-modules-dir=none src/server.ts
        '';
      };

      dev = pkgs.writeShellApplication {
        name = "${name}-dev";
        runtimeInputs = [ deno ];
        text = ''
          ${env}
          exec deno task serve
        '';
      };
    in
    {
      packages.${name} = pkg;
      packages."${name}-dev" = dev;
      packages."${name}-deps" = denoDeps;

      apps.${name} = {
        type = "app";
        program = lib.getExe pkg;
      };
      apps."${name}-dev" = {
        type = "app";
        program = lib.getExe dev;
      };

      devShells.${name} = pkgs.mkShell {
        packages = [ deno ];
        shellHook = env;
      };
    };
}
