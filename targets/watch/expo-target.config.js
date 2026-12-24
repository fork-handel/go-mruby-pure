/** @type {import('@bacons/apple-targets/app.plugin').Config} */
module.exports = {
  type: "watch",
  name: "watchapp",
  displayName: "plaat.fm",
  bundleIdentifier: ".watch",
  icon: "../../assets/brand/icon-1024.png",
  deploymentTarget: "10.0",
  colors: {
    $accent: "#1e1e20",
  },
  entitlements: {
    "com.apple.security.application-groups": ["group.fm.plaat.app"],
  },
};
