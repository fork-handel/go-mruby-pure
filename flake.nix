{
  inputs = {
    nixpkgs.url = "github:nixos/nixpkgs/nixos-26.05";
    nixpkgs-unstable.url = "github:NixOS/nixpkgs/a391f95d4557d685fd8e5dc0d4b1f9271aa2f342";

    flake-parts.url = "github:hercules-ci/flake-parts";
    flake-parts.inputs.nixpkgs-lib.follows = "nixpkgs";

    nix2flatpak.url = "github:neobrain/nix2flatpak";

    expo-icons-papyrus = {
      url = "github:n-at-han-k/expo-icons-papyrus";
      inputs.nixpkgs-unstable.follows = "nixpkgs";
    };

    git-hooks.url = "github:cachix/git-hooks.nix";
    git-hooks.inputs.nixpkgs.follows = "nixpkgs";

    plaat-fm-linux = {
      url = "path:./linux";
      inputs.nixpkgs.follows = "nixpkgs";
    };
  };

  outputs =
    inputs@{ flake-parts, ... }:
    flake-parts.lib.mkFlake { inherit inputs; } {
      systems = [
        "x86_64-linux"
        "aarch64-linux"
        "x86_64-darwin"
        "aarch64-darwin"
      ];

      imports = [
        ./packages/app-store1/flake-module.nix
        ./packages/app-store2/flake-module.nix
      ];

      # ./server is its own flake (server/flake.nix); it owns the opencloud
      # devShells and packages.

      perSystem =
        {
          config,
          lib,
          system,
          ...
        }:
        let
          pkgs =
            if system == "x86_64-darwin" then
              inputs.nixpkgs.legacyPackages.${system}
            else
              inputs.nixpkgs-unstable.legacyPackages.${system};
          expoIcons =
            let
              package = inputs.expo-icons-papyrus.packages.${system}.expo-icons-papyrus;
              # The Papirus tarball holds files whose names differ only by case
              # (abdownloadmanager.svg / ABDownloadManager.svg). macOS's
              # case-insensitive filesystem merges those pairs when the archive is
              # unpacked, so the tree hashes differently than on Linux and the hash
              # pinned upstream (a case-sensitive filesystem) never matches there.
              # None of the icons in icons.json collide, so the generated icons are
              # the same, but the fixed-output derivation needs the merged hash.
              darwinPapirusHash = "sha256-cH1RhlHiNqul5tnW7gdTZESOa6VkkxSrhM0LOdgP4t8=";
            in
            if !pkgs.stdenv.hostPlatform.isDarwin then
              package
            else
              package.overrideAttrs (old: {
                papirus = old.papirus.overrideAttrs (_: {
                  outputHash = darwinPapirusHash;
                  hash = darwinPapirusHash;
                });
              });
          plaat-fm-web = pkgs.callPackage ./nix/package/plaat-fm-web { expo-icons-papyrus = expoIcons; };
          web-container = pkgs.callPackage ./web-container.nix { dist = plaat-fm-web; };
          linuxPackages = inputs.plaat-fm-linux.packages.${system} or { };

          hasGitHooks = inputs.git-hooks.lib ? ${system};
          preCommitCheck =
            if hasGitHooks then
              inputs.git-hooks.lib.${system}.run {
                src = ./.;
                hooks = {
                  biome.enable = true;
                  # Files outside biome.json's includes (e.g. test/) are skipped, not an error.
                  biome.settings.flags = "--no-errors-on-unmatched";
                };
              }
            else
              null;
        in
        {
          packages = {
            inherit plaat-fm-web web-container;
            expo-icons-papyrus = expoIcons;
            web-gtk = plaat-fm-web.override { gtk = true; };
          } // linuxPackages;

          # Run the hooks with `nix fmt`.
          formatter = if hasGitHooks then preCommitCheck.formatter else pkgs.nixfmt;

          # Run the hooks in a sandbox with `nix flake check`.
          # Read-only filesystem and no internet access.
          checks = lib.optionalAttrs hasGitHooks {
            pre-commit-check = preCommitCheck;
          };

          # Enter a development shell with `nix develop`.
          # The hooks will be installed automatically.
          # Or run pre-commit manually with `nix develop -c pre-commit run --all-files`
          # The repo-root devShell. nodejs/pnpm/expo-icons come from
          # nixpkgs-unstable because package.json's packageManager field names
          # that pnpm build.
          devShells.default =
            let
              enabledPackages = if hasGitHooks then preCommitCheck.enabledPackages else [ ];
              gitHookShell =
                if hasGitHooks then
                  ''
                    ln -sfn ${preCommitCheck.config.configFile} .pre-commit-config.yaml
                    ${preCommitCheck.config.package}/bin/prek install \
                      --git-dir "$(git rev-parse --path-format=absolute --git-common-dir)" \
                      -c .pre-commit-config.yaml -t pre-commit >/dev/null
                  ''
                else
                  "";
            in
            pkgs.mkShell {
              buildInputs = enabledPackages;
              packages = [
                pkgs.nodejs
                pkgs.pnpm
                pkgs.pm2
                expoIcons
                pkgs.librsvg
                pkgs.imagemagick
                pkgs.fontconfig
                pkgs.tbls
              ]
              ++ lib.optionals (!hasGitHooks) [ pkgs.biome ]
              ++ lib.optionals pkgs.stdenv.hostPlatform.isDarwin [
                pkgs.cocoapods
                pkgs.fastlane
                pkgs.ruby
              ];

              # git-hooks.nix's own shellHook installs into git's effective hooks
              # dir, which is a global core.hooksPath when one is set. Install
              # into this repo's .git/hooks instead; a global hook that delegates
              # to .git/hooks then runs it.
              shellHook = ''
                ${gitHookShell}

                export PATH="${pkgs.ruby}/bin:$PATH"
                # Nix's apple-sdk sets DEVELOPER_DIR/SDKROOT to a store path, which breaks
                # real Xcode/iOS builds (xcodebuild, pod install, EAS local builds).
                # Do not use xcode-select -p here: inside nix develop it may return the Nix apple-sdk path.
                if [[ "$(uname -s)" == "Darwin" ]]; then
                  export DEVELOPER_DIR="/Applications/Xcode.app/Contents/Developer"
                  unset SDKROOT
                fi
                export E2E_PLATFORM="''${E2E_PLATFORM:-web}"
                export EXPO_UNSTABLE_MCP_SERVER="''${EXPO_UNSTABLE_MCP_SERVER-1}"
                export PM2_HOME="$PWD/.pm2"
                unset name

                if [ ! -d node_modules ]; then
                  echo "node_modules not found — running 'pnpm install'..."
                  pnpm install
                fi

              if [ ! -f assets/fonts/lucide-icons.ttf ]; then
                echo "assets/fonts/lucide-icons.ttf not found — importing from @plaat-fm/lucide-icons..."
                mkdir -p assets/fonts
                cp node_modules/@plaat-fm/lucide-icons/font/lucide-icons.ttf assets/fonts/
                node hack/generate-lucide-glyph-map.mjs
              fi

              echo
              echo "  pm2 start ecosystem.config.cjs"
              echo "                        run metro, dev browser and Pepperoni"
              echo "  pm2 logs              their logs"
              echo "  pnpm lint             eslint"
              echo "  npx tsc --noEmit      typecheck"
              echo "  pnpm exec tsx hack/database-schema-visual.ts && tbls doc --rm-dist"
              echo "                        regenerate docs/database schema visual"
              echo "  pnpm remove-comments [<path-name>, ...]"
              echo "                        remove JS/TS comments in place"
              echo "  hack/brand-icons.sh"
              echo "                        re-render every icon from assets/brand/src"
              echo
            '';
          };
        };
    };
}

