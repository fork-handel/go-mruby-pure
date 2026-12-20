---
name: expo-dev
description: Build, install and debug plaat-fm on a physical iOS device from this Linux machine. Use whenever the task involves EAS builds, getting the app onto the iPad, Expo Orbit, reading device or Metro logs, expo-doctor failures, native config in app.json vs the committed ios/ project, or diagnosing a failed EAS build. There is no Mac here, so most Expo documentation does not apply; the working paths are recorded below because each one was arrived at by eliminating the obvious approaches first.
---

# Expo dev on Linux, against a tethered iPad

No Mac, no simulator. The device is `NK iPad` (`00008027-0015252C1AF8402E`), registered
to Apple team `A79KWU5V46` and paired with `usbmuxd` already.

## Build and install

```sh
bin/build-expo
```

One job: builds the iOS dev client on EAS, waits, and hands it to Orbit, which
installs it over USB. It takes no arguments. Keep it that way.

A dev client is the point — it loads the bundle from Metro, so a JS change is a
reload, not another eight-minute build. `eas.json`'s `preview` profile bakes the
bundle in; only reach for it when the build has to stand on its own. The dev
client needs `expo-dev-client` installed, or the `development-device` profile
builds without the runtime that makes it work.

Then serve the bundle:

```sh
npx expo start --dev-client
```

## Logs

`.expo/dev/logs/start.log` is the one that matters: JSONL, written whether or not
a terminal is attached, so it is readable from a script or an agent. Device
`console.log` arrives as `metro:client_log`; bundler failures as
`metro:bundling:failed`.

```sh
tail -c 400000 .expo/dev/logs/start.log | python3 -c '
import json, sys
for line in sys.stdin:
    try: e = json.loads(line)
    except ValueError: continue
    if e.get("_e") in ("metro:client_log", "metro:bundling:failed"):
        print(e.get("level", "bundling"), str(e.get("data") or e.get("message"))[:300])
'
```

It grows without bound — it reached 239MB — so truncate it rather than let it sit.

React Native DevTools (Console, Sources, Network, Memory, Components, Profiler)
is `j` in the Metro terminal. It works against a dev client on a physical device,
but needs a human at the keyboard.

### Native logs (extensions, and crashes before JS boots)

JS logging never reaches an app extension — the File Provider, share and action
extensions are separate processes with no Metro connection. Their only channel
is the device syslog. Expo's docs say to use Console.app, which is macOS only.

`libimobiledevice` is not installed; fetch it per invocation over the same
usbmuxd the pairing already uses:

```sh
nix shell nixpkgs#libimobiledevice --command idevice_id -l        # confirm pairing
nix shell nixpkgs#libimobiledevice --command idevicesyslog > /tmp/syslog.txt
```

Redirect, never stream to a terminal: it is the whole device, roughly **30MB a
minute**. Capture a window around the action being debugged, then grep the file.

Two things make this much less useful than it looks:

- **Most of it is redacted.** `fileproviderd` logs its interesting values
  through `os_log`'s `%{public}`-less interpolation, so domain identifiers,
  client states and errors all print as `<private>`. Lines like
  `received new batch (updated:0, deleted:0, changeToken:<private>,
  error:(null))` are as specific as it gets without installing an Apple logging
  profile on the device.
- **Our own extensions log nothing.** `targets/*/` has no `os_log` at all, so a
  failing enumeration produces no line of ours to find. Add logging before
  reaching for the syslog to diagnose our code, or the capture only proves the
  extension was asked to run.

What the syslog *does* answer, without any of our own logging:

```sh
# Is the extension registered and being spawned at all?
grep -o 'xpcservice<fm\.plaat\.app\.file-provider[^>]*>' /tmp/syslog.txt | sort -u

# Did the app process reach the network, and when?
grep -E 'TrackedFlow.*fm\.plaat\.app' /tmp/syslog.txt | tail
```

A `runningboardd` line naming `fm.plaat.app.file-provider` means iOS found a
registered domain and launched the extension for it — so an empty folder in
Files after that is our enumeration returning nothing or throwing, not a
registration or entitlement problem.

## Orbit

Orbit installs the build. Talk to its **local http api** — the same thing the
build page's "Open with Orbit" button talks to:

```sh
curl -H 'Origin: https://expo.dev' http://localhost:35783/orbit/status
curl -H 'Origin: https://expo.dev' http://localhost:35783/orbit/devices
curl -H 'Origin: https://expo.dev' "http://localhost:35783/orbit/open?url=$ENCODED"
```

Ports are tried in order: 35783, 47909, 44171, 50799. A request without an
`Origin` of expo.dev/expo.test/exp.host/localhost gets a 403. `/orbit/open`
rewrites `https://` to `expo-orbit://` and the parser normalises
`scheme://download` to `scheme:///download`, so the url to pass is
`https://download/?url=<percent-encoded ipa url>`, percent-encoded again as the
query value.

Do not try to open the `expo-orbit://` deep link instead:

- `xdg-open` starts a **second Orbit**. Orbit takes a single-instance lock but
  has no `second-instance` handler, so the new process neither passes the url to
  the running app nor quits.
- `google-chrome <deep-link>` silently does nothing; Chrome ignores an unknown
  scheme given on the command line, and only prompts on a page-initiated
  navigation.

`/orbit/devices` is worth calling first: "you don't have the required device"
from Orbit usually just means the iPad is unplugged.

Orbit caches the download and the extracted `.app` under
`$TMPDIR/$(id -un)/expo-orbit-nodejs`. Clear the whole directory, not just
`downloads-cache` — the extracted app is the larger half.

## The committed ios/ is the source of truth

`ios/` is checked in, so this is **not** a CNG project and EAS does not prebuild.
It therefore ignores these keys in `app.json`: `scheme`, `userInterfaceStyle`,
`orientation`, `plugins`, `ios`, `android`. `expo-doctor` fails one check over
exactly this.

So a native change has to be made in **both** places — `app.json`/a config plugin
for a future prebuild, and the committed `ios/` for the build that actually ships.
Two live examples:

- `ios.supportsTablet` is inert. What makes the binary universal is
  `TARGETED_DEVICE_FAMILY = "1,2"` in `ios/plaatfm.xcodeproj/project.pbxproj`.
  With `= 1` the iPad is not an eligible device and Orbit refuses the build.
- `plugins: ["./plugins/withMinimalWindowing"]` never runs on EAS. The compact
  iPadOS 26 window controls work because `ios/plaatfm/AppDelegate.swift` carries
  the `ExpoAppSceneDelegate` subclass and `ios/plaatfm/Info.plist` carries the
  matching `UIApplicationSceneManifest`.

Check what shipped by reading the artifact rather than guessing:

```sh
python3 -c "
import plistlib; d = plistlib.load(open('<app>/Info.plist','rb'))
print(d.get('UIDeviceFamily'), 'UIApplicationSceneManifest' in d)"
```

and `embedded.mobileprovision` for `ProvisionedDevices`.

## Odds and ends

- `.easignore` is only read at the git root (`~/infra/clan`), not in this
  directory. eas-cli resolves it from `git rev-parse --show-toplevel`.
- gitignore syntax cannot re-include a file whose parent directory is excluded:
  `vendor/*` then `!vendor/keep`, never `vendor` then `!vendor/keep`.
- pnpm does not hoist, so a native module reachable only as somebody else's
  transitive dependency resolves at build time but is invisible to `expo-doctor`
  and fragile. Depend on it directly.
- `expo install --fix` aligns everything to the SDK, including downgrades.
- `lsusb` prints nothing useful on this machine. Check the device with sysfs:

```sh
for d in /sys/bus/usb/devices/*; do
  [ "$(cat $d/idVendor 2>/dev/null)" = 05ac ] && echo "$(cat $d/product): $(cat $d/serial)"
done
```

- EAS reports "Unknown error. See logs of the ... phase" and nothing else.
  `bin/build-expo` already digs the real error out of `builds.byId.logFiles` via
  GraphQL using the `expo-session` secret in `~/.expo/state.json`.
- The Metal toolchain warning during `LinkAssetCatalog` ("search path
  ... Metal.xctoolchain/usr/lib/swift/iphoneos not found") is noise.
