{ config, lib, pkgs, ... }:

let
  cfg = config.programs.plaat-fm;

  web-gtk = pkgs.callPackage ../../package/plaat-fm-web { gtk = true; };
  gtk = pkgs.callPackage ../../linux/package-plaat-fm-gtk.nix { plaat-fm-web = web-gtk; };
in
{
  options.programs.plaat-fm = {
    enable = lib.mkEnableOption "the plaat.fm desktop client";

    packages = lib.mkOption {
      type = lib.types.listOf lib.types.package;
      default = [ gtk ];
      defaultText = lib.literalExpression "[ plaat-fm-gtk ]";
      description = "plaat.fm desktop packages to install.";
    };

    gtkPackage = lib.mkOption {
      type = lib.types.package;
      default = gtk;
      defaultText = lib.literalExpression "plaat-fm-gtk";
      description = ''
        The GTK build to install. Named separately from `packages` because the
        flake module overrides that list with the package perSystem builds.
      '';
    };
  };

  config = lib.mkIf cfg.enable {
    # Packages, and nothing else. The user units are installed and enabled by
    # plaat-fm-gtk itself (Sync::Units), so they are the app's business rather
    # than this module's: the app is what knows whether it is set up, and a
    # unit here would be a second, stale copy of what it writes.
    environment.systemPackages = cfg.packages;
  };
}
