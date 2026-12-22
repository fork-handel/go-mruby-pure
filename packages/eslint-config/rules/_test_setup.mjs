// RuleTester under node:test. Run with `node --test packages/eslint-config/rules/`.
import { describe, it } from "node:test";

import { RuleTester } from "eslint";
import tseslint from "typescript-eslint";

globalThis.describe = describe;
globalThis.it = it;

export function createRuleTester() {
  return new RuleTester({
    languageOptions: {
      parser: tseslint.parser,
      parserOptions: { ecmaFeatures: { jsx: true }, sourceType: "module" },
    },
  });
}
