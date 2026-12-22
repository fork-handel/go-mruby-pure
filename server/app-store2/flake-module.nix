{
  perSystem =
    { pkgs, ... }:
    let
      # Same defaults docker-compose.yaml passes the container.
      env = ''
        export PORT="''${PORT:-9102}"
        export APP_NAME="''${APP_NAME:-StoreTwo}"
        export APP_ID="''${APP_ID:-store-two}"
        export BASE_URL="''${BASE_URL:-https://store2.localhost:18000}"
        export EXTENSIONS="''${EXTENSIONS:-md,rtf}"
      '';
    in
    {
      # `nix run .#app-store2` (from server/) starts the Metro server.
      apps.app-store2 = {
        type = "app";
        program = pkgs.lib.getExe (
          pkgs.writeShellApplication {
            name = "app-store2";
            runtimeInputs = [ pkgs.deno ];
            text = ''
              ${env}
              root="$(git rev-parse --show-toplevel 2>/dev/null || echo ..)"
              export DENO_CERT="$root/server/docker/caddy-root.crt"
              cd "$root/server/app-store2"
              exec deno task serve
            '';
          }
        );
      };

      devShells.app-store2 = pkgs.mkShell {
        packages = [ pkgs.deno ];
        shellHook = env;
      };
    };
}
