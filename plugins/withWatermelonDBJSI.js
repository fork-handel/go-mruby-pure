const { withSettingsGradle, withAppBuildGradle, withMainApplication } = require("expo/config-plugins")

// WatermelonDB's Android JSI module isn't autolinked. Mattermost links it by hand
// in refs/mattermost-mobile/android/{settings.gradle,app/build.gradle} and
// MainApplication.kt; this adds the same three lines to the generated project.
const SETTINGS = `include ':watermelondb-jsi'
project(':watermelondb-jsi').projectDir = new File(rootProject.projectDir, '../node_modules/@nozbe/watermelondb/native/android-jsi')`
const DEPENDENCY = "    implementation project(':watermelondb-jsi')"
const IMPORT = "import com.nozbe.watermelondb.jsi.WatermelonDBJSIPackage"
const PACKAGE = "          add(WatermelonDBJSIPackage())"

const insertAfter = (contents, marker, line, name) => {
  if (contents.includes(line)) return contents
  if (!contents.includes(marker)) throw new Error(`withWatermelonDBJSI: "${marker.trim()}" not found in ${name}`)
  return contents.replace(marker, `${marker}\n${line}`)
}

/** @type {import('expo/config-plugins').ConfigPlugin} */
const withWatermelonDBJSI = (config) => {
  config = withSettingsGradle(config, (config) => {
    config.modResults.contents = insertAfter(config.modResults.contents, "include ':app'", SETTINGS, "settings.gradle")
    return config
  })
  config = withAppBuildGradle(config, (config) => {
    config.modResults.contents = insertAfter(config.modResults.contents, 'implementation("com.facebook.react:react-android")', DEPENDENCY, "app/build.gradle")
    return config
  })
  return withMainApplication(config, (config) => {
    let contents = insertAfter(config.modResults.contents, "import com.facebook.react.PackageList", IMPORT, "MainApplication")
    contents = insertAfter(contents, "PackageList(this).packages.apply {", PACKAGE, "MainApplication")
    config.modResults.contents = contents
    return config
  })
}

module.exports = withWatermelonDBJSI
