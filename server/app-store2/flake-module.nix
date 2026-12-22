{
  perSystem =
    { pkgs, ... }:
    let
      # Same defaults docker-compose.yaml passes the container.
      env = ''
        export PORT="''${PORT:-9102}"
        export BASE_URL="''${BASE_URL:-https://store2.localhost:18000}"
      '';
    in
    {
      # `nix run .#app-store2` (from server/) starts the Metro server, from the flake's own source.
      apps.app-store2 = {
        type = "app";
        program = pkgs.lib.getExe (
          pkgs.writeShellApplication {
            name = "app-store2";
            runtimeInputs = [ pkgs.deno ];
            text = ''
              ${env}
              cd ${./.}
              exec deno run -A --node-modules-dir=none npm:metro@0.88.1 serve --host 0.0.0.0 --port "$PORT"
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
