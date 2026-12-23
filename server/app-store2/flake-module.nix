{
  perSystem =
    { pkgs, lib, ... }:
    let
      name = "app-store2";
      deno = pkgs.deno;

      # Fixed-output hash for the dependency cache. Regenerate with
      # `deno task deps-hash` whenever deno.json/deno.lock change.
      depsHash = import ./deps-hash.nix;
      # The task sets this and runs `nix build --impure`, forcing a rebuild with
      # a fake hash so nix reports the real one instead of reusing a stale cache.
      regenerateHashes = builtins.getEnv "APP_STORE_DEPS_HASH_FAKE" == "1";

      # Same defaults docker-compose.yaml passes the container.
      env = ''
        export PORT="''${PORT:-18003}"
        export BASE_URL="''${BASE_URL:-https://store2.localhost}"
      '';

      # Never include node_modules: deno builds it from DENO_DIR at run time.
      src = lib.cleanSourceWith {
        src = ./.;
        filter = path: type: lib.cleanSourceFilter path type && baseNameOf path != "node_modules";
      };

      # Dependencies, fetched with network access (fixed-output derivation).
      # Only the manifests go in, so editing the app does not refetch.
      denoDeps = pkgs.stdenvNoCC.mkDerivation {
        name = "${name}-deps";
        src = lib.fileset.toSource {
          root = ./.;
          fileset = lib.fileset.unions [
            ./deno.json
            ./deno.lock
            ./package.json
          ];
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
        # Keep only the extracted packages: sqlite caches, registry packuments
        # and jsr manifests change over time and would break the hash.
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

      # The Metro server wrapper, as a package so deploys can build exactly
      # what pm2 runs (`nix build .#${name}`) before restarting anything.
      pkg = pkgs.writeShellApplication {
        inherit name;
        runtimeInputs = [ deno ];
        text = ''
              ${env}
              # Deno writes into DENO_DIR and the project; the store is read-only.
              # A fixed directory, wiped on start, so deno can be exec'd and
              # pm2 signals it directly.
              work="''${XDG_CACHE_HOME:-$HOME/.cache}/${name}"
              if [ -e "$work" ]; then chmod -R u+w "$work"; rm -rf "$work"; fi
              mkdir -p "$work/server" "$work/packages"
              cp -r ${src} "$work/server/${name}"
              cp -r ${../../packages/ui} "$work/packages/ui"
              cp -r ${../../assets} "$work/assets"
              cp -r ${denoDeps} "$work/deno"
              chmod -R u+w "$work"
              export DENO_DIR="$work/deno"
              cd "$work/server/${name}"
              exec deno run -A --cached-only npm:metro@0.88.2 serve --host 0.0.0.0 --port "$PORT"
            '';
      };
    in
    {
      packages.${name} = pkg;
      # Built directly by `deno task deps-hash` to compute its hash.
      packages."${name}-deps" = denoDeps;

      # `nix run .#${name}` (from server/) starts the Metro server.
      apps.${name} = {
        type = "app";
        program = lib.getExe pkg;
      };

      devShells.${name} = pkgs.mkShell {
        packages = [ deno ];
        shellHook = env;
      };
    };
}
