# Rewrites a pnpm v9 lockfile so every package resolves to a local tarball
# fetched by its own fixed-output `fetchurl`, keyed by the integrity hash the
# lockfile already carries. `pnpm install --offline` then needs no network and
# no aggregate pnpmDeps hash: changing one dependency refetches one tarball.
#
# Adapted from firezone/firezone#15604. Parsing is pure string work -- no IFD --
# because the `packages:` section has a fixed shape: one blank-line-separated
# block per package, whose first line is the key and second the resolution.
{ lib
, fetchurl
, writeText
}:
lockfile:
let
  text = builtins.readFile lockfile;

  section = lib.head (
    lib.splitString "\nsnapshots:\n" (lib.last (lib.splitString "\npackages:\n" text))
  );

  blocks = lib.filter (block: block != "") (lib.splitString "\n\n" section);

  parse =
    block:
    let
      lines = lib.filter (line: line != "") (lib.splitString "\n" block);
      matched = builtins.match
        "  '?([^']+)@([^@']+)'?:    resolution: [{]([^}]+)[}]"
        (lib.concatStrings (lib.take 2 lines));
    in
    if matched == null then
      throw "pnpm-lock.nix: unsupported lockfile entry:\n${block}"
    else
      let
        name = lib.elemAt matched 0;
        version = lib.elemAt matched 1;
        resolution = lib.elemAt matched 2;
        integrity = lib.head (builtins.match ".*integrity: ([^,}]+).*" resolution);
        tarball = builtins.match ".*tarball: ([^,}]+).*" resolution;
        baseName = lib.last (lib.splitString "/" name);
      in
      lib.nameValuePair "{${resolution}}" "{integrity: ${integrity}, tarball: file:${
        fetchurl {
          name = if tarball == null then "${baseName}-${version}.tgz" else "${baseName}-git.tgz";
          url =
            if tarball == null then
              "https://registry.npmjs.org/${name}/-/${baseName}-${version}.tgz"
            else
              lib.head tarball;
          hash = integrity;
        }
      }}";

  replacements = builtins.listToAttrs (map parse blocks);
in
writeText "pnpm-lock.yaml" (
  builtins.replaceStrings (lib.attrNames replacements) (lib.attrValues replacements) text
)
