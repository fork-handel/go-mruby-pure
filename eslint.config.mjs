import tseslint from "typescript-eslint";

import kremlin from "./eslint-rules/index.mjs";

export default [
  {
    ignores: [
      "node_modules/**",
      "dist/**",
      ".expo/**",
      "android/**",
      "ios/**",
      "linux/**",
      "linux.bak/**",
      "server/**",
      "refs/**",
      "packages/expo-icons-papyrus/**",
      "hack/**",
      "gnome-extension/**",
      "modules/**",
      "targets/**",
      "plugins/**",
      "nix/**",
      "docs/**",
      "public/**",
      "bin/**",
      "patches/**",
      "test/**",
      "test/e2e/**",
      "eslint-rules/**",
    ],
  },
  {
    files: ["src/**/*.{ts,tsx,js,jsx}"],
    languageOptions: {
      parser: tseslint.parser,
      parserOptions: { ecmaFeatures: { jsx: true }, sourceType: "module" },
    },
    plugins: { kremlin },
    rules: {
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
      "kremlin/navigation-single-mover": "error",
      "kremlin/screen-id-argument": "error",
      "kremlin/redirect-preserves-params": "error",
      "kremlin/rest-tests-canonical-shape": "error",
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
      "kremlin/http-client-single-source": "error",
      "kremlin/keychain-single-source": "error",
      "kremlin/queries-are-read-only": "error",
      "kremlin/observe-single-unwraps": "error",
      "kremlin/no-watermelondb-outside-queries": "error",
      "kremlin/no-fetchonly-outside-remote-actions": "error",
      "kremlin/ui-state-not-from-fetch": "error",
      "kremlin/queries-have-structured-tests": "error",
      "kremlin/actions-catch-logs-errors": "error",
      "kremlin/actions-tests-canonical-shape": "error",
      "kremlin/no-logging-in-queries-rest": "error",
      "kremlin/shell-session-single-writer": "error",
      "kremlin/stable-store-effect-deps": ["error", {
        stableHooks: ["usePathname"],
        writers: ["setSelection", "setAvailable", "toggleSelection", "pruneSelection", "replaceSelection", "publishAvailable"],
      }],
      "kremlin/token-refresh-single-source": "error",
      "kremlin/test-helper-usage": "error",
      "kremlin/database-tests-lifecycle": "error",
      "kremlin/local-actions-tests-canonical-shape": "error",
      "kremlin/component-tests-canonical-shape": "error",
    },
  },
  // Rules scoped to packages/** below need the plugin registered there too.
  {
    files: ["packages/**/*.{ts,tsx}"],
    languageOptions: {
      parser: tseslint.parser,
      parserOptions: { ecmaFeatures: { jsx: true }, sourceType: "module" },
    },
    plugins: { kremlin },
  },
  // An extension index says up front what it registers.
  {
    files: ["src/extensions/**/index.ts", "packages/{extension-*,preview-extension-*}/**/index.ts", "src/extensions/*.ts"],
    rules: { "kremlin/extension-manifest-comment": "error" },
  },
  // Biome formats src except the extension trees, whose layout is part of the
  // extension lints (aligned tables, manifest headers). The import-list style
  // is enforced where the formatter does not run.
  {
    files: ["src/extensions/**/*.{ts,tsx}", "packages/{extension-*,preview-extension-*}/**/*.{ts,tsx}", "packages/extension-system/**/*.{ts,tsx}"],
    rules: { "kremlin/multiline-imports": "error" },
  },
  // visibility.ts's operator table reads as a table, so its values line up.
  {
    files: ["packages/extension-system/visibility.ts"],
    rules: { "kremlin/aligned-object-values": "error" },
  },
  // +html.tsx is expo-router's web-only static shell; DOM elements are required.
  // A framed app builds these widgets from their tailwind-variants configs,
  // so the config is the only place their classes may live.
  {
    files: ["packages/ui/*.tsx"],
    rules: {
      "kremlin/adw-variants": "error",
      "kremlin/no-inline-classes": "error",
    },
  },

  { files: ["src/app/+html.tsx"], rules: { "kremlin/no-dom-elements": "off" } },

  // Vendored verbatim from opencloud-eu/web so it stays diffable against
  // upstream -- see src/lib/yjs/useYjsSession.ts. House style would mean
  // rewriting it, which is the one thing a vendored file must not have done
  // to it. Its own `shims.ts` and `react.ts` are ours and are not exempt.
  // Ported from opencloud-eu/web-extensions, kept diffable against it.
  {
    files: ["packages/preview-extension-excalidraw/excalidrawAdapter.ts"],
    rules: {
      "kremlin/multiline-imports": "off",
      "kremlin/no-relative-imports": "off",
      "kremlin/types-at-top": "off",
    },
  },

  // Vendored from 10play/10tap-editor; same reason as the yjs session below.
  {
    files: ["src/lib/bridge/BridgeExtension.ts", "src/lib/bridge/factories.ts", "src/lib/bridge/statePublisher.ts"],
    rules: {
      "kremlin/multiline-imports": "off",
      "kremlin/no-relative-imports": "off",
      "kremlin/types-at-top": "off",
    },
  },

  {
    files: ["src/lib/yjs/useYjsSession.ts", "src/lib/yjs/types.ts", "src/lib/yjs/index.ts"],
    rules: {
      "kremlin/multiline-imports": "off",
      "kremlin/no-relative-imports": "off",
      "kremlin/types-at-top": "off",
    },
  },

  // The Tiptap editor, likewise vendored from opencloud-eu/web. `extensions`
  // here are Tiptap's, which `inline-extensions` -- a rule about the
  // extension *system* -- cannot tell apart from ours, so it is off for the
  // whole editor including the parts we wrote against its contract.
  {
    files: [
      "src/lib/editor/**/*.ts",
      "src/lib/editor/**/*.tsx",
      "packages/preview-extension-text-editor/components/MarkdownEditorDom.tsx",
      // A "use dom" directive is a statement, so nothing may precede it --
      // including the file's own types.
      "packages/preview-extension-excalidraw/components/ExcalidrawCanvas.tsx",
    ],
    rules: {
      // These render inside a DOM component, where the DOM is the point.
      "kremlin/no-dom-elements": "off",
      "kremlin/inline-extensions": "off",
      "kremlin/multiline-imports": "off",
      "kremlin/no-relative-imports": "off",
      "kremlin/types-at-top": "off",
    },
  },
];
