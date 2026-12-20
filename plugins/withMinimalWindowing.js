const fs = require("fs")
const path = require("path")
const { withDangerousMod } = require("expo/config-plugins")

// iPadOS 26 draws full-size window controls unless the scene delegate returns
// a preferredWindowingControlStyle. SDK 58's prebuild generates
// ios/<name>/SceneDelegate.swift as `class SceneDelegate: ExpoAppSceneDelegate`
// with "Extension point for config plugins" in the body, which is where this
// goes -- so the delegate class and the scene manifest stay Expo's.
//
// No multiple scenes: react native is single-scene through 0.88, and
// expo-dev-launcher takes the key window outright
// (UIApplication.shared.windows.first { $0.isKeyWindow }), so a second window
// aborts on UIViewControllerHierarchyInconsistency. Revisit when react native
// supports more than one surface.
const METHOD = `
  @available(iOS 26.0, *)
  func preferredWindowingControlStyle(for scene: UIWindowScene) -> UIWindowScene.WindowingControlStyle {
    .minimal
  }
`

const MARKER = "  // Extension point for config plugins."

/** @type {import('expo/config-plugins').ConfigPlugin} */
module.exports = (config) => {
  config = withDangerousMod(config, [
    "ios",
    (cfg) => {
      const file = path.join(
        cfg.modRequest.platformProjectRoot,
        cfg.modRequest.projectName,
        "SceneDelegate.swift",
      )
      let contents = fs.readFileSync(file, "utf8")

      if (!contents.includes("preferredWindowingControlStyle")) {
        if (!contents.includes(MARKER)) {
          throw new Error("withMinimalWindowing: no extension point in the generated SceneDelegate")
        }
        contents = contents.replace(MARKER, MARKER + "\n" + METHOD)
        fs.writeFileSync(file, contents)
      }
      return cfg
    },
  ])

  return config
}
