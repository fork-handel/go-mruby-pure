{ config, ... }:
{
  systemd.services.opencloud-hls-purge = {
    description = "Purge OpenCloud HLS cache";
    serviceConfig = {
      Type = "oneshot";
      User = "opencloud";
      Group = "opencloud";
      Environment = [
        "OC_BASE_DATA_PATH=/var/lib/opencloud"
        "OC_CONFIG_DIR=/etc/opencloud"
      ];
      ExecStart = "${config.services.opencloud.package}/bin/opencloud webdav hls-purge";
      Nice = 10;
      IOSchedulingClass = "idle";
    };
  };

  systemd.timers.opencloud-hls-purge = {
    wantedBy = [ "timers.target" ];
    timerConfig = {
      OnBootSec = "30m";
      OnUnitActiveSec = "6h";
      RandomizedDelaySec = "30m";
    };
  };
}
