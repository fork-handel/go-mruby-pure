{
  inputs = {
    nixpkgs.url = "github:nixos/nixpkgs/nixos-26.05";
    flake-parts.url = "github:hercules-ci/flake-parts";
    flake-parts.inputs.nixpkgs-lib.follows = "nixpkgs";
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

      imports = [ inputs.flake-parts.flakeModules.partitions ];

      # Only nixosModules are needed by the deployment; keep everything else
      # behind a partition so `nix build .#nixosModules...` does not evaluate
      # the gemsets and devShells.
      partitionedAttrs.packages = "projects";
      partitionedAttrs.apps = "projects";
      partitionedAttrs.devShells = "projects";
      partitionedAttrs.checks = "projects";

      # One flake-module per directory, each contributing that directory's
      # devShell (and packages, where it has any).
      partitions.projects.module = {
        imports = [
          ./flake-module.nix
          ./opencloud/flake-module.nix
          ./opencloud-default-apps/flake-module.nix
          ./opencloud-default-wopi/flake-module.nix
          ./app-store1/flake-module.nix
          ./app-store2/flake-module.nix
        ];
      };

      flake.nixosModules = {
        opencloud-default-apps = ./opencloud-default-apps/nixos-module.nix;
        opencloud-default-wopi = ./opencloud-default-wopi/nixos-module.nix;
        opencloud-hls = ./opencloud/nixos-module.nix;
      };
    };
}
