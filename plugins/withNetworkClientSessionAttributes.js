const { withPodfile } = require("expo/config-plugins")

// @mattermost/react-native-network-client ships two podspecs, and its main pod
// depends on the second (react-native-network-client-session-attributes).
// Autolinking only links the main one, so `pod install` fails with "Unable to
// find a specification". Mattermost declares it in its Podfile
// (refs/mattermost-mobile/ios/Podfile); this does the same for the generated one.
const LINE =
  "  pod 'react-native-network-client-session-attributes', :path => '../node_modules/@mattermost/react-native-network-client'"

const MARKER = "  use_expo_modules!"

/** @type {import('expo/config-plugins').ConfigPlugin} */
const withNetworkClientSessionAttributes = (config) =>
  withPodfile(config, (config) => {
    const contents = config.modResults.contents
    if (!contents.includes(LINE)) {
      if (!contents.includes(MARKER)) {
        throw new Error(`withNetworkClientSessionAttributes: "${MARKER.trim()}" not found in the Podfile`)
      }
      config.modResults.contents = contents.replace(MARKER, `${MARKER}\n${LINE}`)
    }
    return config
  })

module.exports = withNetworkClientSessionAttributes
