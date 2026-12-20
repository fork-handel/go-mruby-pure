/** @type {import('@bacons/apple-targets/app.plugin').Config} */
module.exports = {
  type: "action",
  name: "actionextension",
  displayName: "Open in OpenCloud",
  // Matches targets/file-provider's deploymentTarget so the app doesn't need
  // two minimum-iOS floors.
  deploymentTarget: "16.0",
  frameworks: ["UniformTypeIdentifiers"],
  // Shared with the app (and the File Provider extension) so this extension
  // can read the session. Keep in sync with app.json ios.entitlements.
  entitlements: {
    "com.apple.security.application-groups": ["group.fm.plaat.app"],
    // The session's tokens live in the shared keychain, not the App Group's
    // plist. Keep in sync with app.json and KEYCHAIN_ACCESS_GROUP.
    "keychain-access-groups": ["$(AppIdentifierPrefix)fm.plaat.shared"],
  },
};
