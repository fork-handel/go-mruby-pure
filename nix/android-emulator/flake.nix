{
  description = "Android emulator shell for plaat.fm Detox E2E — standalone, not part of the app dev environment";

  # Same nixpkgs rev as the root flake's devShell (nixpkgs-unstable): its
  # androidenv repo.json knows build-tools 37.0.0 / platform 37 that RN 0.88
  # needs; the nixos-26.05 pin tops out at build-tools 36.1.0.
  inputs.nixpkgs.url = "github:NixOS/nixpkgs/a391f95d4557d685fd8e5dc0d4b1f9271aa2f342";

  outputs =
    { nixpkgs, ... }:
    let
      systems = [
        "x86_64-linux"
        "aarch64-linux"
      ];
    in
    {
      devShells = nixpkgs.lib.genAttrs systems (
        system:
        let
          pkgs = import nixpkgs {
            inherit system;
            config.allowUnfree = true;
          };

          # The emulator system image ABI must match the host: x86_64 hosts
          # run the x86_64 google_apis image, aarch64 hosts the arm64 one.
          abi = if system == "aarch64-linux" then "arm64-v8a" else "x86_64";

          androidenv = pkgs.androidenv.override { licenseAccepted = true; };
          composition = androidenv.composeAndroidPackages {
            cmdLineToolsVersion = "latest";
            buildToolsVersions = [ "37.0.0" ];
            platformVersions = [
              "35"
              "37"
            ];
            systemImageTypes = [ "google_apis" ];
            abiVersions = [ abi ];
            includeEmulator = true;
            includeSystemImages = true;
            includeCmake = true;
            cmakeVersions = [ "3.22.1" ];
            includeNDK = true;
            ndkVersion = "27.1.12297006";
          };
          sdk = composition.androidsdk;
        in
        pkgs.mkShell {
          packages = [
            sdk
            composition.emulator
            composition.platform-tools
            pkgs.jdk17
            pkgs.nodejs
            pkgs.pnpm
          ];

          env = {
            ANDROID_SDK_ROOT = "${sdk}/libexec/android-sdk";
            ANDROID_HOME = "${sdk}/libexec/android-sdk";
            JAVA_HOME = "${pkgs.jdk17.home}";
          };

          shellHook = ''
            echo
            echo "  Android emulator shell (ANDROID_SDK_ROOT=$ANDROID_SDK_ROOT)"
            echo "  ./create_android_emulator.sh   boot detox_pixel_8_api_35, install APKs, run the Detox suite"
            echo "  pnpm run test:e2e:android:build / :test"
            echo "  see android-detox-setup.md for the one-time setup notes"
            echo
          '';
        }
      );
    };
}
