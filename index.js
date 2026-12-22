import "./reactDevtools";
import "react-native-get-random-values";
import "@copilotkit/react-native/polyfills";
import "@expo/metro-runtime";

import { renderRootComponent } from "expo-router/build/renderRootComponent";
import App from "./App";

// This file should only import and register the root. No components or exports
// should be added here: a module that exports a component is a Fast Refresh
// boundary, so Metro re-runs it on change and renderRootComponent would call
// createRoot on #root a second time (removeChild NotFoundError). Same split as
// Expensify's index.js: App lives in its own module, index.js only registers.
renderRootComponent(App);
