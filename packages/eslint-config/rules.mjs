// Rule sets, split by what they guard. The root config composes all of them
// for src/; a package's own eslint.config.mjs composes only what applies to it.

export const commonRules = {
  "kremlin/inline-extensions": "error",
  "kremlin/manifest-key-order": "error",
  "kremlin/multiline-extensions": "error",
  "kremlin/no-dom-elements": "warn",
  "kremlin/no-relative-imports": "error",
  "kremlin/aligned-extension-points": "error",
  "kremlin/destructure-extension-point": "error",
  // Disabled while the extension system is refactored (internal apps moving
  // to packages/extension-*; dynamic config being removed). Re-enable when
  // docs/generated is the source of truth again.
  "kremlin/extension-graph": "off",
  "kremlin/extension-point-constants": "error",
  "kremlin/private-extension-points": "error",
  "kremlin/types-at-top": "error",
  "kremlin/dialogs-single-source": "error",
};

export const coreRules = {
  "kremlin/rest-tests-canonical-shape": "error",
  "kremlin/http-client-single-source": "error",
  "kremlin/queries-are-read-only": "error",
  "kremlin/observe-single-unwraps": "error",
  "kremlin/no-watermelondb-outside-queries": "error",
  "kremlin/no-fetchonly-outside-remote-actions": "error",
  "kremlin/queries-have-structured-tests": "error",
  "kremlin/actions-catch-logs-errors": "error",
  "kremlin/actions-tests-canonical-shape": "error",
  "kremlin/no-logging-in-queries-rest": "error",
  "kremlin/shell-session-single-writer": "error",
  "kremlin/test-helper-usage": "error",
  "kremlin/database-tests-lifecycle": "error",
  "kremlin/local-actions-tests-canonical-shape": "error",
};

export const appRules = {
  "kremlin/navigation-single-mover": "error",
  "kremlin/screen-id-argument": "error",
  "kremlin/redirect-preserves-params": "error",
  "kremlin/navigation-store-single-writer": "error",
  "kremlin/launch-owns-deeplinks": "error",
  "kremlin/ui-uses-actions": "error",
  "kremlin/hook-subscriptions-narrow": ["error", { allowWholeState: [
    "prefs_store", "app_bar_store", "route_store", "search_bar_store",
    "side_bar_store", "vault_store", "clipboard_store", "messages_store",
    "pickers_store", "uploads_store", "apps_store", "regular_apps_store",
    "abilities_store", "capabilities_store", "header_content_store", "web_config_store",
  ] }],
  "kremlin/selection-store-ownership": "error",
  "kremlin/keychain-single-source": "error",
  "kremlin/ui-state-not-from-fetch": "error",
  "kremlin/stable-store-effect-deps": ["error", {
    stableHooks: ["usePathname"],
    writers: ["setSelection", "setAvailable", "toggleSelection", "pruneSelection", "replaceSelection", "publishAvailable"],
  }],
  "kremlin/token-refresh-single-source": "error",
  "kremlin/component-tests-canonical-shape": "error",
};
