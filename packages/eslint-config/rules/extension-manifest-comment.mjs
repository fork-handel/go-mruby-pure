import { REPO_ROOT } from "./_root.mjs";
// The header of an extension index: every extension this file registers, its
// type and the point it fills — one line per point, so an extension at three
// points is three lines.
//
// AUTOFIXABLE: the block is written and rewritten from the file itself.

import fs from "node:fs";
import path from "node:path";

import { propertyNamed } from "./extension-point-nodes.mjs";

const SOURCES = [path.join("packages", "core", "constants", "index.ts"), path.join("packages", "extension-system", "extension-points.ts")];
// Both quote styles: the formatter decides which one a file uses.
const DECL = /export const ([A-Z0-9_]+)(?::[^=]+)?\s*=\s*(?:"([^"]*)"|'([^']*)')/g;

const cache = new Map();

/** The id strings the constants stand for, so the header reads as ids. */
function constants(cwd) {
  const stamp = SOURCES.map((f) => fs.statSync(path.join(cwd, f)).mtimeMs).join();
  if (cache.get(cwd)?.stamp !== stamp) {
    const map = new Map();
    for (const f of SOURCES)
      for (const m of fs.readFileSync(path.join(cwd, f), "utf8").matchAll(DECL)) map.set(m[1], m[2] ?? m[3]);
    cache.set(cwd, { stamp, map });
  }
  return cache.get(cwd).map;
}

const MARKER = "Registered by this file:";

const isExtension = (node) =>
  node?.type === "ObjectExpression" && !!propertyNamed(node, "extensionPointIds");

export default {
  meta: {
    type: "layout",
    docs: { description: "head an extension index with what it registers" },
    fixable: "code",
    schema: [],
    messages: { header: "The header does not match what this file registers." },
  },

  create(context) {
    const source = context.sourceCode;
    const known = constants(REPO_ROOT);
    const local = new Map();
    const rows = [];

    /** The id itself, with `${...}` left in place where it is not a constant. */
    const value = (node) => {
      if (node.type === "Literal") return String(node.value);
      if (node.type === "Identifier") return local.get(node.name) ?? known.get(node.name) ?? node.name;
      if (node.type === "TemplateLiteral")
        return node.quasis
          .map((q, i) => {
            const e = node.expressions[i];
            if (!e) return q.value.cooked;
            const resolved = e.type === "Identifier" ? (local.get(e.name) ?? known.get(e.name)) : undefined;
            return q.value.cooked + (resolved ?? `\${${source.getText(e)}}`);
          })
          .join("");
      return source.getText(node);
    };

    return {
      VariableDeclarator(node) {
        if (node.id.type === "Identifier" && node.init?.type === "Literal")
          local.set(node.id.name, String(node.init.value));
      },

      ObjectExpression(node) {
        if (!isExtension(node)) return;
        const id = propertyNamed(node, "id");
        const type = propertyNamed(node, "type");
        const points = propertyNamed(node, "extensionPointIds").value;
        if (!id || !type || points.type !== "ArrayExpression") return;
        for (const point of points.elements)
          rows.push([value(id.value), String(type.value.value), value(point)]);
      },

      "Program:exit"(program) {
        if (!rows.length) return;

        const width = [0, 1].map((i) => Math.max(...rows.map((r) => r[i].length)) + 2);
        const header = [
          "/**",
          ` * ${MARKER}`,
          " *",
          ...rows.map(
            (r) => ` * ${r[0].padEnd(width[0])}${r[1].padEnd(width[1])}${r[2]}`,
          ),
          " */",
        ].join("\n");

        const imports = program.body.filter((n) => n.type === "ImportDeclaration");
        const after = imports.length ? imports[imports.length - 1].range[1] : 0;
        const existing = source
          .getAllComments()
          .find((c) => c.type === "Block" && c.value.includes(MARKER));

        if (existing && source.getText(existing) === header) return;

        context.report({
          loc: (existing ?? program).loc.start,
          messageId: "header",
          fix: (fixer) =>
            existing
              ? fixer.replaceText(existing, header)
              : fixer.insertTextAfterRange([0, after], `\n\n${header}`),
        });
      },
    };
  },
};
