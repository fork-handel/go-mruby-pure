# devShell for ./ -- the toolchain `rake build` needs to produce
# opencloud/upstream/dist/binaries/opencloud-linux-amd64 for docker compose.
{
  perSystem =
    { pkgs, ... }:
    {
      devShells.default = pkgs.mkShell {
        packages = with pkgs; [
          gnumake
          go
          nodejs
          pnpm
          ruby
          rubyPackages.rake
          git
          pkg-config
          gcc
        ];
      };
    };
}
