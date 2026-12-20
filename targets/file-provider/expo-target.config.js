/** @type {import('@bacons/apple-targets/app.plugin').Config} */
module.exports = {
  type: "file-provider",
  name: "fileprovider",
  displayName: "OpenCloud",
  // NSFileProviderReplicatedExtension is iOS 16+.
  deploymentTarget: "16.0",
  frameworks: ["FileProvider", "UniformTypeIdentifiers"],
  // Shared with the app so the extension can read the session.
  entitlements: {
    "com.apple.security.application-groups": ["group.fm.plaat.app"],
    // The session's tokens live in the shared keychain, not the App Group's
    // plist. Keep in sync with app.json and KEYCHAIN_ACCESS_GROUP.
    "keychain-access-groups": ["$(AppIdentifierPrefix)fm.plaat.shared"],
  },
};
