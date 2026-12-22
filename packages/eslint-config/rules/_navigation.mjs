import { REPO_ROOT } from "./_root.mjs";
// Shared helpers for the navigation rules. Not a rule itself: `index.mjs`
// never imports this file, and `eslint.config.mjs` ignores `packages/eslint-config/rules/**`.

import path from "node:path";

/** The one place allowed to touch expo-router's imperative API (specs/11 N2). */
export const ADAPTER = "packages/core/utils/navigation.ts";

/** Path of the store that mirrors the navigator (specs/11 N9 / P9). */
export const NAVIGATION_STORE = "packages/core/store/navigation_store.ts";

/**
 * `context.filename` (ESLint 9+) or the legacy getter, as a repo-relative
 * path with `/` separators. ESLint passes an absolute path in real runs and
 * whatever the test case set under RuleTester, so both must compare equal to
 * the constants above.
 */
export function filenameOf(context) {
  const raw = String(context.filename ?? context.getFilename());
  const cwd = REPO_ROOT;
  const relative = path.relative(cwd, raw).split(path.sep).join("/");
  return relative.startsWith("..") ? raw.replaceAll("\\", "/") : relative;
}

/** Tests may mock the router; they are not call sites. */
export function isTestFile(filename) {
  return (
    /\.(test|spec)\.[cm]?[jt]sx?$/.test(filename) ||
    filename.includes("/__tests__/") ||
    filename.includes("/test/")
  );
}
