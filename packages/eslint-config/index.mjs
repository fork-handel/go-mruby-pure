import tseslint from "typescript-eslint";

import plugin from "./rules/index.mjs";

export { appRules, commonRules, coreRules } from "./rules.mjs";
export { plugin };

import { commonRules, coreRules } from "./rules.mjs";

/** Parses ts/tsx and registers the `kremlin` plugin. Every config starts here. */
export const typescript = {
  files: ["**/*.{ts,tsx,js,jsx}"],
  languageOptions: {
    parser: tseslint.parser,
    parserOptions: { ecmaFeatures: { jsx: true }, sourceType: "module" },
  },
  plugins: { kremlin: plugin },
};

/** `files` for every entry, for a root config that lints several trees. */
export const scoped = (files, configs) => configs.map((config) => ({ ...config, files }));

/** packages/core. */
export const core = [typescript, { files: typescript.files, rules: { ...commonRules, ...coreRules } }];

/** An extension package: its index says what it registers, and its imports are multiline. */
export const extension = [
  typescript,
  { files: ["**/index.ts"], rules: { "kremlin/extension-manifest-comment": "error" } },
  { files: typescript.files, rules: { "kremlin/multiline-imports": "error" } },
];

/** packages/ui: the widgets build their classes from their variants config only. */
export const ui = [
  typescript,
  { files: typescript.files, rules: { "kremlin/adw-variants": "error", "kremlin/no-inline-classes": "error" } },
];
