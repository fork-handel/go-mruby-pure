import { appRules, commonRules, coreRules, scoped, typescript } from "@plaatfm/eslint-config";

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
      "packages/eslint-config/rules/**",
    ],
  },
  ...scoped(["src/**/*.{ts,tsx,js,jsx}", "packages/core/**/*.{ts,tsx,js,jsx}"], [
    typescript,
    { rules: { ...commonRules, ...coreRules, ...appRules } },
  ]),
  // Rules scoped to packages/** below need the plugin registered there too.
  ...scoped(["packages/**/*.{ts,tsx}"], [typescript]),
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
  // upstream -- see packages/preview-extension-text-editor/yjs/useYjsSession.ts. House style would mean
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
    files: ["packages/preview-extension-text-editor/bridge/BridgeExtension.ts", "packages/preview-extension-text-editor/bridge/factories.ts", "packages/preview-extension-text-editor/bridge/statePublisher.ts"],
    rules: {
      "kremlin/multiline-imports": "off",
      "kremlin/no-relative-imports": "off",
      "kremlin/types-at-top": "off",
    },
  },

  {
    files: ["packages/preview-extension-text-editor/yjs/useYjsSession.ts", "packages/preview-extension-text-editor/yjs/types.ts", "packages/preview-extension-text-editor/yjs/index.ts"],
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
      "packages/preview-extension-text-editor/editor/**/*.ts",
      "packages/preview-extension-text-editor/editor/**/*.tsx",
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
