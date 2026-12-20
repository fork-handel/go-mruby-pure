{
  perSystem =
    { pkgs, system, ... }:
    let
      protobufPlatforms = {
        "x86_64-linux" = {
          platform = "x86_64-linux-gnu";
          sha256 = "1nql9q5hlrr63n8d1swx8bi1kc1898m6g35f179g28z4fc484nnj";
        };
        "aarch64-linux" = {
          platform = "aarch64-linux-gnu";
          sha256 = "0sai9xbbi6766aipkaw3253hchzvrwrjmnkf4zb6x7x5xb39w9y3";
        };
        "x86_64-darwin" = {
          platform = "x86_64-darwin";
          sha256 = "1fl4ffb8blwjxy15gm6fnhqzg3na9kpd4ai07dq8kxgp8jix46wd";
        };
        "aarch64-darwin" = {
          platform = "arm64-darwin";
          sha256 = "05v952qya5sy8nwyycmdsc5c3r0xla2xcpqxkjnxifdsdc7823gp";
        };
      };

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

      vodozemacPlatforms = {
        "x86_64-linux" = {
          platform = "x86_64-linux-gnu";
          sha256 = "17sv2ccpbgxn7ymj6yf2kgc5z6f6j2rqfi4ivkxijzdkpsmksjzj";
        };
        "aarch64-linux" = {
          platform = "aarch64-linux-gnu";
          sha256 = "0c471xf3p8k6ylzi1jh2cfzfrwvr1bhf8pgfriavj9h9nrybyvd8";
        };
        "x86_64-darwin" = {
          platform = "x86_64-darwin";
          sha256 = "1kl0np4lkcngwpw3j87b0c7mp6krwq8cs4q20xsj60ckqbjvjcj7";
        };
        "aarch64-darwin" = {
          platform = "arm64-darwin";
          sha256 = "03qdp7dzmbpgmcds5w42vbd4n0hfqijync4bm8g6d7f9w3y639p1";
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
        google-protobuf = platformGem protobufPlatforms "google-protobuf";
        nokogiri = platformGem nokogiriPlatforms "nokogiri";
        vodozemac = platformGem vodozemacPlatforms "vodozemac";
      };

      gems = pkgs.bundlerEnv {
        name = "opencloud-default-apps";
        ruby = pkgs.ruby_3_4;
        gemfile = ./Gemfile;
        lockfile = ./Gemfile.lock;
        inherit gemset;
      };

      pnpmDeps = pkgs.fetchPnpmDeps {
        pname = "ratalada";
        version = "0";
        src = ./.;
        fetcherVersion = 4;
        hash = "sha256-AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";
      };
    in
    {
      packages.opencloud-default-apps-gems = gems;

      devShells.opencloud-default-apps = pkgs.mkShell {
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
          pkgs.postgresql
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
