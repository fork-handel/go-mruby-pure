{
  description = "iOS simulator shell for plaat.fm Detox E2E — standalone, used on the Mac (not part of the app dev environment)";

  # Same nixpkgs rev as the repo root flake (nixos-26.05).
  inputs.nixpkgs.url = "github:nixos/nixpkgs/c06b4ae3d6599a672a6210b7021d699c351eebda";

  outputs =
    { nixpkgs, ... }:
    let
      systems = [
        "aarch64-darwin"
        "x86_64-darwin"
      ];
    in
    {
      devShells = nixpkgs.lib.genAttrs systems (
        system:
        let
          pkgs = nixpkgs.legacyPackages.${system};
        in
        pkgs.mkShell {
          # Toolchain for the Detox iOS lane. Xcode itself (xcodebuild,
          # xcrun simctl) comes from the host Mac's Xcode install and is
          # not provided by Nix.
          packages = [
            pkgs.nodejs_22
            pkgs.pnpm
            pkgs.cocoapods
            pkgs.ruby_3_4
          ];

          shellHook = ''
            echo
            echo "  iOS emulator shell (macOS only — simulator/Xcode tools come from the host Xcode)"
            echo "  pnpm run test:e2e:ios:build / :test"
            echo "  see mac-sim-setup.md for the remote-Mac lane"
            echo
          '';
        }
      );
    };
}
