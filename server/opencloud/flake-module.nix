# devShell for ./opencloud -- nothing of its own; the overlay is built by
# `rake build` one directory up, so ./opencloud/.envrc uses ..#default.
{
  perSystem =
    { pkgs, ... }:
    {
      packages.opencloud-hls-overlay = pkgs.runCommand "opencloud-hls-overlay" { } ''
        cp -r ${./overlay} $out
      '';
    };
}
