import "./reactDevtools";
import "react-native-get-random-values";
import "@copilotkit/react-native/polyfills";
import "@expo/metro-runtime";

import { createElement } from "react";
import LogBox from "@expo/log-box/LogBox";
import { ExpoRoot } from "expo-router";
import { Head } from "expo-router/build/head";
import { renderRootComponent } from "expo-router/build/renderRootComponent";
import { ctx } from "@plaatfm/extension-system/routerContext";

if (__DEV__) {
  // Web e2e: the playwright harness flags the browser context before load
  // (test/e2e/playwright/support/fixtures/index.ts sets localStorage "plaat.e2e"); same
  // pattern as the reference's RUNNING_E2E -> ignoreAllLogs. Without this,
  // the dev LogBox overlay intercepts taps (e.g. over mobile bottom-sheet
  // dialog buttons) and obscures the page state specs assert on. NOTE: this
  // must be @expo/log-box's LogBox — react-native-web's LogBox export is a
  // no-op stub, and Expo Router mounts @expo/log-box's ErrorToast UI.
  let isE2e = false;
  try {
    isE2e =
      globalThis.localStorage?.getItem("plaat.e2e") === "1" ||
      process.env.EXPO_PUBLIC_RUNNING_E2E === "true";
  } catch {
    isE2e = false;
  }
  if (isE2e) {
    LogBox.ignoreAllLogs(true);
  }
}

export function App() {
  return createElement(Head.Provider, null, createElement(ExpoRoot, { context: ctx }));
}

renderRootComponent(App);
