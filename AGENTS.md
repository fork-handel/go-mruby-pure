This project uses Nix devShells... `nix develop --command`...

Testing (unit, e2e, the browser container, the `plaat` CLI): read TESTING.md first. To run e2e tests, start by opening the testing UI (TESTING.md, "Start here").

## iOS development

Build the signed iPhone app and its embedded Watch app locally with `bin/build-ios-locally`. It enters the Nix shell and runs EAS Build with Xcode. Use `bin/install-ios-locally` to install the IPA on a connected iPhone or iPad.

```sh
# Development client (default). Requires a running Metro server.
bin/build-ios-locally development
bin/install-ios-locally development

# Check Metro first. If it isn't running, start it under project-local PM2.
curl http://localhost:8081/status
nix develop --command bin/dev

# Standalone internal Release build with bundled JavaScript.
bin/build-ios-locally preview
bin/install-ios-locally preview

# App Store Release build. Increments the build number.
bin/build-ios-locally production

# Select a device or install a specific IPA.
xcrun devicectl list devices
DEVICE="<device identifier>" bin/install-ios-locally development
bin/install-ios-locally /path/to/app.ipa
```

Keep Metro running while using the development client. Connect the phone and Mac to the same network and open the LAN URL in the client. Rebuild and reinstall after native or Watch changes. For JavaScript-only changes, reload the app.

Both scripts default to `development`. The build also accepts `development-device` and forwards extra arguments to EAS. IPAs land in `tmp/plaatfm.ipa`, `tmp/preview/plaatfm.ipa` or `tmp/production/plaatfm.ipa`. Set `EAS_LOCAL_BUILD_ARTIFACTS_DIR` on both commands to override the directory. Without `DEVICE`, the installer selects the first connected iPhone or iPad.

### Watch logs

In macOS Console, select the paired Watch under Devices, start streaming, enable Info messages and filter by subsystem `fm.plaat.app.watch`. Reproduce the issue. For the iPhone side, select the iPhone and filter by subsystem `fm.plaat.app` and category `companions` or `watch-browse`.

```sh
# Launch the Watch app with its console attached. Use the Watch identifier from the list.
xcrun devicectl list devices
xcrun devicectl device process launch --device "<watch identifier>" --console fm.plaat.app.watch

# Native WatchConnectivity messages on the USB-connected iPhone
nix shell nixpkgs#libimobiledevice --command idevicesyslog --no-colors -x -p plaatfm -m plaat-watch

# JavaScript on the paired iPhone
nix develop --command env PM2_HOME="$PWD/.pm2" pm2 logs metro
```

## PNPM commands

Do not add new pnpm run commands without prior authorization.
The commands are our interface to the project and therefore one way in which we understand the proeject. When the commands are littered with shit, not only does it increase complexity, it also provokes the thought that it's acceptable to add junk commands that do absolutely fuck all instead of working with the architecture of the project.

