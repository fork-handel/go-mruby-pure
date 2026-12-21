{ lib, pkgs, ... }:

let
  apps = [
    "tasks"
    "matrix"
    "operaton"
    "contacts"
    "calendar"
    "mail"
  ];

  appsFile = pkgs.writeText "regular-apps.json" (
    builtins.toJSON (
      map (id: {
        inherit id;
        url = "/_apps/${id}/";
        config = "/_apps/${id}/config";
      }) apps
    )
  );

  appsEnvFile = "/run/opencloud-apps-env/env";
  traefikPort = 9082;

  src = lib.cleanSourceWith {
    src = lib.cleanSource ./.;
    filter = path: _type: baseNameOf path != "node_modules";
  };

  buildContext = pkgs.runCommand "opencloud-default-apps-context" { } /* bash */ ''
    mkdir -p $out
    cp -r ${src}/. $out/
  '';
in
{
  systemd.services.opencloud-api.environment.REGULAR_APPS_FILE = appsFile;

  clan.core.vars.generators.matrix-device.files.encryption-key = {
    owner = lib.mkForce "root";
    group = lib.mkForce "root";
  };

  systemd.services.opencloud-apps-env = {
    description = "EnvironmentFile for the /_apps containers, from systemd credentials";

    before = [ "docker-compose.service" ];
    requiredBy = [ "docker-compose.service" ];

    wants = [ "systemd-creds.service" ];
    after = [ "systemd-creds.service" ];

    serviceConfig = {
      Type = "oneshot";
      RemainAfterExit = true;
      RuntimeDirectory = "opencloud-apps-env";
      RuntimeDirectoryMode = "0700";
      UMask = "0077";
      LoadCredentialEncrypted = [
        "matrix_encryption_key"
        "opencloud_app_token_secret"
        "baikal_dav_secret"
      ];
    };

    script = /* bash */ ''
      key="$(cat "$CREDENTIALS_DIRECTORY/matrix_encryption_key")"
      token="$(cat "$CREDENTIALS_DIRECTORY/opencloud_app_token_secret")"
      dav="$(cat "$CREDENTIALS_DIRECTORY/baikal_dav_secret")"
      [ -n "$key" ] && [ -n "$token" ] && [ -n "$dav" ] || exit 1

      {
        printf 'MATRIX_ENCRYPTION_KEY=%s\n' "$key"
        printf 'APP_TOKEN_SECRET=%s\n' "$token"
        printf 'DAV_SECRET=%s\n' "$dav"
      } > ${appsEnvFile}
      chmod 0400 ${appsEnvFile}
    '';
  };

  services.nginx.commonHttpConfig = lib.mkAfter /* nginx */ ''
    map $http_cookie $apps_cookie {
      default "";
      "~*(?<rack_session>rack\.session=[^;]+)" "$rack_session";
    }
  '';

  services.nginx.virtualHosts.opencloud.locations."/_apps/" = {
    proxyPass = "http://127.0.0.1:${toString traefikPort}";
    proxyWebsockets = true;
    extraConfig = /* nginx */ ''
      proxy_buffering off;
      client_max_body_size 0;

      proxy_buffer_size 16k;
      proxy_buffers 8 16k;
      proxy_busy_buffers_size 32k;

      proxy_set_header X-Forwarded-Proto $scheme;
      proxy_set_header X-Forwarded-Host $host;

      proxy_set_header Cookie $apps_cookie;
    '';
  };

  environment.etc."docker/compose/opencloud-apps/compose.yaml".source = ./compose.yaml;
  environment.etc."docker/build/opencloud-default-apps".source = buildContext;
}
