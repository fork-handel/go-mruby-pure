{
  perSystem =
    { pkgs, system, ... }:
    let
      nokogiriPlatforms = {
        "x86_64-linux" = {
          platform = "x86_64-linux-gnu";
          sha256 = "0sm0h74pnjfxl1y2mzdy5wmysrc4rwnwwlnp34zmx4981d2ax7rp";
        };
        "aarch64-linux" = {
          platform = "aarch64-linux-gnu";
          sha256 = "13qsqdvwdnykaja86ks2lwyb828j5dv5rpakg82hbr3d99jgns8j";
        };
        "x86_64-darwin" = {
          platform = "x86_64-darwin";
          sha256 = "0l85yw2c4iwhb7cpwfr3xyjx9lwmcpbkqjx7ajchxw71sdbp1lbz";
        };
        "aarch64-darwin" = {
          platform = "arm64-darwin";
          sha256 = "09rmsqfzkipxi4zyp0wm54xcynni2ww9bipb6rxmkrl66a2vjvd4";
        };
      };

      gemsetAttrs = import ./gemset.nix;

      platformGem =
        platforms: name:
        let
          selected = platforms.${system} or (throw "${name} has no precompiled gem for ${system}");
          generic = gemsetAttrs.${name};
        in
        generic
        // {
          inherit (selected) platform;
          source = generic.source // {
            inherit (selected) sha256;
          };
        };

      gemset = gemsetAttrs // {
        nokogiri = platformGem nokogiriPlatforms "nokogiri";
      };

      gems = pkgs.bundlerEnv {
        name = "opencloud-default-wopi";
        ruby = pkgs.ruby_3_4;
        gemfile = ./Gemfile;
        lockfile = ./Gemfile.lock;
        inherit gemset;
      };

      pnpmDeps = pkgs.fetchPnpmDeps {
        pname = "opencloud-default-wopi";
        version = "0";
        src = ./.;
        fetcherVersion = 4;
        hash = "sha256-AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";
      };
    in
    {
      packages.opencloud-default-wopi-gems = gems;

      devShells.opencloud-default-wopi = pkgs.mkShell {
        packages = [
          gems
          gems.wrappedRuby
          pkgs.pkg-config
          pkgs.bundix
          pkgs.git
          pkgs.libyaml
          pkgs.openssl
          pkgs.overmind
          pkgs.tmux
          pkgs.nodejs
          pkgs.pnpm
        ];

        BUNDLE_FORCE_RUBY_PLATFORM = "false";
        BUNDLE_FROZEN = "false";
        pnpmDeps = pnpmDeps;

        shellHook = ''
          bundix -l
          pnpm install
          git add -N .
          unset RUBYOPT
          export BUNDLE_GEMFILE="$PWD/Gemfile"
        '';
      };
    };
}
