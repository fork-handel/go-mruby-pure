const fs = require("fs")
const path = require("path")
const { withAndroidStyles, withDangerousMod, withFinalizedMod } = require("expo/config-plugins")

// A full-bleed background image behind the splash logo, light and dark, the way
// Mattermost does it (refs/mattermost-mobile: SplashScreen.storyboard on iOS,
// the launch_screen layer-list on Android). expo-splash-screen only takes a
// background *colour*, so this adds the image on top of what it generates:
// list it AFTER "expo-splash-screen" in app.json, with the same colours.
//
//   ["./plugins/withSplashBackground", {
//     "image": "./assets/plaat-fm/splash_screen/ios/SplashBackground.imageset/SplashBackground@3x.png",
//     "dark": "./assets/plaat-fm/splash_screen/ios/SplashBackground.imageset/SplashBackgroundDark@3x.png"
//   }]
//
// iOS: an imageset plus an aspect-fill image view pinned to the edges, inserted
// behind the logo in SplashScreen.storyboard. The storyboard is written by
// expo-splash-screen's own base mod, so this runs as a finalized mod, after it.
//
// Android: the system splash on Android 12+ is a colour plus a masked icon and
// cannot show a full-screen image, so the image goes in the window background of
// AppTheme -- what shows from the moment the system splash is dismissed until
// React draws its first frame. Below Android 12 it is the whole splash.

const IOS_IMAGESET = "SplashBackground.imageset"
const IOS_IMAGE_NAME = "SplashBackground"
const IOS_VIEW_ID = "PLAAT-SplashBackground"
const IOS_CONTAINER_ID = "EXPO-ContainerView"
const IOS_LOGO_ID = "EXPO-SplashScreen"

const ANDROID_IMAGE = "splashscreen_background_image.png"
const ANDROID_WINDOW_BACKGROUND = "splashscreen_window_background"

function resolveAsset(projectRoot, file, label) {
  if (typeof file !== "string" || !file) {
    throw new Error(`withSplashBackground: "${label}" is required`)
  }
  const resolved = path.resolve(projectRoot, file)
  if (!fs.existsSync(resolved)) {
    throw new Error(`withSplashBackground: ${label} not found at ${resolved}`)
  }
  return resolved
}

/** PNG width and height from the IHDR chunk, for the storyboard's <image> entry. */
function pngSize(file) {
  const header = fs.readFileSync(file).subarray(0, 24)
  if (header.toString("ascii", 1, 4) !== "PNG") {
    throw new Error(`withSplashBackground: ${file} is not a PNG`)
  }
  return { width: header.readUInt32BE(16), height: header.readUInt32BE(20) }
}

function writeIosImageset(imagesetDir, image, dark) {
  fs.rmSync(imagesetDir, { recursive: true, force: true })
  fs.mkdirSync(imagesetDir, { recursive: true })
  fs.copyFileSync(image, path.join(imagesetDir, "background.png"))
  const images = [{ idiom: "universal", filename: "background.png" }]
  if (dark) {
    fs.copyFileSync(dark, path.join(imagesetDir, "background_dark.png"))
    images.push({
      idiom: "universal",
      appearances: [{ appearance: "luminosity", value: "dark" }],
      filename: "background_dark.png",
    })
  }
  fs.writeFileSync(
    path.join(imagesetDir, "Contents.json"),
    JSON.stringify({ images, info: { version: 1, author: "plaat" } }, null, 2),
  )
}

function patchStoryboard(contents, { width, height }) {
  if (contents.includes(IOS_VIEW_ID)) return contents

  const logo = new RegExp(`^([ \\t]*)<imageView [^>]*id="${IOS_LOGO_ID}"`, "m").exec(contents)
  if (!logo) {
    throw new Error(`withSplashBackground: no "${IOS_LOGO_ID}" image view in SplashScreen.storyboard`)
  }
  const indent = logo[1]
  const view =
    `${indent}<imageView clipsSubviews="YES" userInteractionEnabled="NO" contentMode="scaleAspectFill" ` +
    `horizontalHuggingPriority="251" verticalHuggingPriority="251" image="${IOS_IMAGE_NAME}" ` +
    `translatesAutoresizingMaskIntoConstraints="NO" id="${IOS_VIEW_ID}" userLabel="SplashBackground">\n` +
    `${indent}    <rect key="frame" x="0.0" y="0.0" width="393" height="852"/>\n` +
    `${indent}</imageView>\n`
  contents = contents.slice(0, logo.index) + view + contents.slice(logo.index)

  // Pin it to all four edges of the container, which is what puts it behind the logo's centring.
  const edges = ["top", "bottom", "leading", "trailing"]
    .map(
      (edge, i) =>
        `${indent}<constraint firstItem="${IOS_VIEW_ID}" firstAttribute="${edge}" secondItem="${IOS_CONTAINER_ID}" ` +
        `secondAttribute="${edge}" id="PLAAT-bg-${i}"/>`,
    )
    .join("\n")
  if (!contents.includes("<constraints>")) {
    throw new Error("withSplashBackground: no <constraints> in SplashScreen.storyboard")
  }
  contents = contents.replace("<constraints>", `<constraints>\n${edges}`)

  const resource = `<image name="${IOS_IMAGE_NAME}" width="${width}" height="${height}"/>`
  if (contents.includes("<resources>")) {
    contents = contents.replace("<resources>", `<resources>\n        ${resource}`)
  } else {
    contents = contents.replace("</document>", `    <resources>\n        ${resource}\n    </resources>\n</document>`)
  }
  return contents
}

function withIosSplashBackground(config, { image, dark }) {
  return withFinalizedMod(config, [
    "ios",
    (config) => {
      const { projectRoot, platformProjectRoot, projectName } = config.modRequest
      const src = resolveAsset(projectRoot, image, "image")
      const darkSrc = dark ? resolveAsset(projectRoot, dark, "dark") : undefined

      const appDir = path.join(platformProjectRoot, projectName)
      writeIosImageset(path.join(appDir, "Images.xcassets", IOS_IMAGESET), src, darkSrc)

      const storyboard = path.join(appDir, "SplashScreen.storyboard")
      if (!fs.existsSync(storyboard)) {
        throw new Error("withSplashBackground: expo-splash-screen did not generate SplashScreen.storyboard")
      }
      fs.writeFileSync(storyboard, patchStoryboard(fs.readFileSync(storyboard, "utf8"), pngSize(src)))
      return config
    },
  ])
}

const WINDOW_BACKGROUND_XML = `<?xml version="1.0" encoding="utf-8"?>
<layer-list xmlns:android="http://schemas.android.com/apk/res/android">
    <item android:drawable="@color/splashscreen_background"/>
    <item>
        <bitmap
            android:gravity="center|fill_vertical"
            android:src="@drawable/${ANDROID_IMAGE.replace(".png", "")}"
            android:tileMode="disabled"/>
    </item>
    <item>
        <bitmap
            android:gravity="center"
            android:src="@drawable/splashscreen_logo"/>
    </item>
</layer-list>
`

function withAndroidSplashBackground(config, { image, dark }) {
  config = withDangerousMod(config, [
    "android",
    (config) => {
      const { projectRoot, platformProjectRoot } = config.modRequest
      const res = path.join(platformProjectRoot, "app", "src", "main", "res")
      const src = resolveAsset(projectRoot, image, "image")

      // nodpi: the image is one size for every screen, not a density bucket.
      fs.mkdirSync(path.join(res, "drawable-nodpi"), { recursive: true })
      fs.copyFileSync(src, path.join(res, "drawable-nodpi", ANDROID_IMAGE))
      if (dark) {
        fs.mkdirSync(path.join(res, "drawable-night-nodpi"), { recursive: true })
        fs.copyFileSync(resolveAsset(projectRoot, dark, "dark"), path.join(res, "drawable-night-nodpi", ANDROID_IMAGE))
      }

      fs.mkdirSync(path.join(res, "drawable"), { recursive: true })
      fs.writeFileSync(path.join(res, "drawable", `${ANDROID_WINDOW_BACKGROUND}.xml`), WINDOW_BACKGROUND_XML)
      return config
    },
  ])

  return withAndroidStyles(config, (config) => {
    const styles = config.modResults.resources.style ?? []
    const appTheme = styles.find((style) => style.$.name === "AppTheme")
    if (!appTheme) {
      throw new Error('withSplashBackground: no "AppTheme" style in the generated styles.xml')
    }
    const value = `@drawable/${ANDROID_WINDOW_BACKGROUND}`
    appTheme.item = (appTheme.item ?? []).filter((item) => item.$.name !== "android:windowBackground")
    appTheme.item.push({ $: { name: "android:windowBackground" }, _: value })
    return config
  })
}

/** @type {import('expo/config-plugins').ConfigPlugin<{ image: string, dark?: string }>} */
module.exports = (config, props) => {
  if (!props) throw new Error("withSplashBackground: props are required ({ image, dark? })")
  config = withIosSplashBackground(config, props)
  config = withAndroidSplashBackground(config, props)
  return config
}
