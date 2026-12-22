{
  perSystem =
    { pkgs, ... }:
    let
      # Same defaults docker-compose.yaml passes the container.
      env = ''
        export PORT="''${PORT:-9101}"
        export APP_NAME="''${APP_NAME:-StoreOne}"
        export APP_ID="''${APP_ID:-store-one}"
        export BASE_URL="''${BASE_URL:-https://store1.localhost:18000}"
        export EXTENSIONS="''${EXTENSIONS:-txt,csv}"
      '';
    in
    {
      # `nix run .#app-store1` (from server/) starts the Metro server.
      apps.app-store1 = {
        type = "app";
        program = pkgs.lib.getExe (
          pkgs.writeShellApplication {
            name = "app-store1";
            runtimeInputs = [ pkgs.deno ];
            text = ''
              ${env}
              root="$(git rev-parse --show-toplevel 2>/dev/null || echo ..)"
              export DENO_CERT="$root/server/docker/caddy-root.crt"
              cd "$root/server/app-store1"
              exec deno task serve
            '';
          }
        );
      };

      devShells.app-store1 = pkgs.mkShell {
        packages = [ pkgs.deno ];
        shellHook = env;
      };
    };
}
