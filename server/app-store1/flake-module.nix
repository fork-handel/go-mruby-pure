{
  perSystem =
    { pkgs, ... }:
    let
      # Same defaults docker-compose.yaml passes the container.
      env = ''
        export PORT="''${PORT:-9101}"
        export APP_NAME="''${APP_NAME:-StoreOne}"
        export BASE_URL="''${BASE_URL:-https://store1.localhost:18000}"
        export EXTENSIONS="''${EXTENSIONS:-txt,csv}"
      '';
    in
    {
      # `nix run .#app-store1` (from server/) starts the Metro server, from the flake's own source.
      apps.app-store1 = {
        type = "app";
        program = pkgs.lib.getExe (
          pkgs.writeShellApplication {
            name = "app-store1";
            runtimeInputs = [ pkgs.deno ];
            text = ''
              ${env}
              cd ${./.}
              exec deno run -A --node-modules-dir=none npm:metro@0.88.1 serve --host 0.0.0.0 --port "$PORT"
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
