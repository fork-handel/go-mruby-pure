{
  config,
  lib,
  pkgs,
  ...
}:

let
  serverName = "cloud.kremlin.email";
  publicUrl = "https://${serverName}";

  wopiPort = 9444;
  modelerWopiSrc = "https://${serverName}:${toString wopiPort}";

  httpPort = 9310;
  grpcPort = 9311;
  debugPort = 9314;

  envFile = "/run/opencloud-env/env";

  ocConfig = config.clan.core.vars.generators.opencloud-config.files;
  brokerEnv = lib.genAttrs [
    "OC_CACHE_STORE"
    "OC_CACHE_STORE_NODES"
    "OC_EVENTS_ENDPOINT"
    "OC_PERSISTENT_STORE"
    "OC_PERSISTENT_STORE_NODES"
  ] (name: ocConfig.${name}.value);

  traefikPort = 9082;

  proofKeyDir = "/run/opencloud-wopi-env";

  src = lib.cleanSourceWith {
    src = lib.cleanSource ./.;
    filter = path: _type: !(builtins.elem (baseNameOf path) [
      "node_modules"
      "vite"
      "vite-dev"
      "vite-test"
    ]);
  };

  buildContext = pkgs.runCommand "opencloud-default-wopi-context" { } /* bash */ ''
    mkdir -p $out
    cp -r ${src}/. $out/
  '';
in
{
  systemd.services.opencloud-wopi-env = {
    description = "Proof key for the /_modeler container, from systemd credentials";

    before = [ "docker-compose.service" ];
    requiredBy = [ "docker-compose.service" ];

    wants = [ "systemd-creds.service" ];
    after = [ "systemd-creds.service" ];

    serviceConfig = {
      Type = "oneshot";
      RemainAfterExit = true;
      RuntimeDirectory = "opencloud-wopi-env";
      RuntimeDirectoryMode = "0755";
      LoadCredentialEncrypted = [ "opencloud_wopi_proof_key" ];
    };

    script = /* bash */ ''
      key="$(cat "$CREDENTIALS_DIRECTORY/opencloud_wopi_proof_key")"
      [ -n "$key" ] || exit 1

      printf '%s\n' "$key" > ${proofKeyDir}/proof_key.pem
      chmod 0444 ${proofKeyDir}/proof_key.pem
    '';
  };

  systemd.services.opencloud-collaboration-modeler = {
    description = "OpenCloud app provider for the Operaton modeler";
    wantedBy = [ "multi-user.target" ];

    after = [
      "opencloud.service"
      "docker-compose.service"
    ];
    requires = [ "opencloud.service" ];

    environment = brokerEnv // {
      OC_CONFIG_DIR = "/etc/opencloud";
      OC_BASE_DATA_PATH = "/var/lib/opencloud";
      OC_URL = publicUrl;
      OC_INSECURE = "true";
      MICRO_REGISTRY = "nats-js-kv";
      MICRO_REGISTRY_ADDRESS = ocConfig.OC_EVENTS_ENDPOINT.value;

      OTEL_TRACES_EXPORTER = "otlp";
      OTEL_EXPORTER_OTLP_ENDPOINT = "http://127.0.0.1:4317";
      OTEL_SERVICE_NAME = "collaboration-modeler";

      COLLABORATION_SERVICE_NAME = "collaboration-modeler";

      COLLABORATION_HTTP_ADDR = "127.0.0.1:${toString httpPort}";
      COLLABORATION_GRPC_ADDR = "127.0.0.1:${toString grpcPort}";
      COLLABORATION_DEBUG_ADDR = "127.0.0.1:${toString debugPort}";

      COLLABORATION_APP_NAME = "Operaton";
      COLLABORATION_APP_DESCRIPTION = "Edit BPMN, DMN and forms in the Operaton modeler";
      COLLABORATION_APP_ICON = "git-branch";

      COLLABORATION_APP_PRODUCT = "Operaton";

      COLLABORATION_APP_ADDR = "http://127.0.0.1:${toString traefikPort}/_modeler";
      COLLABORATION_APP_INSECURE = "true";

      COLLABORATION_APP_PROOF_DISABLE = "false";

      COLLABORATION_WOPI_SRC = modelerWopiSrc;
    };

    serviceConfig = {
      EnvironmentFile = envFile;
      ExecStart = "${lib.getExe config.services.opencloud.package} collaboration server";

      User = "opencloud";
      Group = "opencloud";
      WorkingDirectory = "/var/lib/opencloud";
      Restart = "always";
      RestartSec = 5;
    };
  };

  services.nginx.virtualHosts.opencloud-modeler-wopi = {
    inherit serverName;
    listen = [
      {
        addr = "0.0.0.0";
        port = wopiPort;
        ssl = true;
      }
      {
        addr = "[::]";
        port = wopiPort;
        ssl = true;
      }
    ];
    onlySSL = true;
    useACMEHost = serverName;

    locations."/wopi/" = {
      proxyPass = "http://127.0.0.1:${toString httpPort}";

      extraConfig = /* nginx */ ''
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-Proto $scheme;
        client_max_body_size 0;
        proxy_request_buffering off;
      '';
    };

    locations."/".extraConfig = "return 404;";
  };

  networking.firewall.allowedTCPPorts = [ wopiPort ];

  services.nginx.virtualHosts.opencloud.locations."/_modeler/" = {
    proxyPass = "http://127.0.0.1:${toString traefikPort}";
    proxyWebsockets = true;
    extraConfig = /* nginx */ ''
      proxy_buffering off;
      client_max_body_size 0;

      proxy_set_header X-Forwarded-Proto $scheme;
      proxy_set_header X-Forwarded-Host $host;

      proxy_set_header Cookie "";
    '';
  };

  environment.etc."docker/compose/opencloud-wopi/compose.yaml".source = ./compose.yaml;
  environment.etc."docker/build/opencloud-default-wopi".source = buildContext;
}
