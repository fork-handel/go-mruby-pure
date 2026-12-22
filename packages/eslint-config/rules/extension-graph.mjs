import { REPO_ROOT } from "./_root.mjs";
// The extension graph is checked by the doc generator, which is the only thing
// that knows it: it runs the real registrations and cross-references them with
// the points. This rule is the gate — `pnpm run docs` is the fix.
//
// Replaces no-unused-extension-point, which guessed at usage by matching
// identifier tokens across src/.

import { execFileSync } from "node:child_process";
import path from "node:path";

const TARGET = path.join("src", "extension-system", "extension-points.ts");
const SCRIPT = path.join("hack", "gen-extension-docs.mjs");

/** One subprocess per lint run, not per file. */
const cache = new Map();

function problems(cwd) {
  if (cache.has(cwd)) return cache.get(cwd);
  let found;
  try {
    execFileSync(process.execPath, [SCRIPT, "--check", "--strict"], { cwd, encoding: "utf8" });
    found = [];
  } catch (err) {
    const output = `${err.stdout ?? ""}${err.stderr ?? ""}`;
    found = output
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean)
      .filter((line) => !/^(wrote|checked) /.test(line));
    if (!found.length) found = [`gen-extension-docs.mjs failed: ${err.message}`];
  }
  cache.set(cwd, found);
  return found;
}

export default {
  meta: {
    type: "problem",
    docs: { description: "the extension graph is sound and docs/generated is current" },
    schema: [],
    messages: { problem: "{{problem}}" },
  },

  create(context) {
    const cwd = REPO_ROOT;
    if (path.resolve(context.filename) !== path.resolve(cwd, TARGET)) return {};

    return {
      Program(node) {
        for (const problem of problems(cwd)) context.report({ node, messageId: "problem", data: { problem } });
      },
    };
  },
};
