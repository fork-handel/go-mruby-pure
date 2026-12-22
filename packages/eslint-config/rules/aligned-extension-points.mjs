import { REPO_ROOT } from "./_root.mjs";
// The point table reads as a table: one point per line, properties in columns,
// and the id constants above it line up on their `=`.
//
// AUTOFIXABLE. Only extension-points.ts is laid out this way.

import path from "node:path";

import { isPoint } from "./extension-point-nodes.mjs";

const FILE = path.join("src", "extension-system", "extension-points.ts");
const INDENT = "  ";

export default {
  meta: {
    type: "layout",
    docs: { description: "line the extension point table up in columns" },
    fixable: "whitespace",
    schema: [],
    messages: {
      align: "Line the point table up in columns.",
      alignConstants: "Line the id constants up on their `=`.",
    },
  },

  create(context) {
    const cwd = REPO_ROOT;
    if (path.resolve(context.filename) !== path.resolve(cwd, FILE)) return {};
    const source = context.sourceCode;

    return {
      Program(program) {
        const consts = program.body
          .filter((n) => n.type === "ExportNamedDeclaration" && n.declaration?.type === "VariableDeclaration")
          .flatMap((n) => n.declaration.declarations)
          .filter((d) => d.id.type === "Identifier" && d.init?.type === "Literal");
        if (!consts.length) return;

        const width = Math.max(...consts.map((d) => d.id.name.length));
        for (const d of consts) {
          const gap = [d.id.range[1], d.init.range[0] - 2];
          if (gap[1] - gap[0] === width - d.id.name.length) continue;
          context.report({
            node: d,
            messageId: "alignConstants",
            fix: (fixer) => fixer.replaceTextRange(gap, " ".repeat(width - d.id.name.length)),
          });
        }
      },

      ArrayExpression(node) {
        const rows = node.elements;
        if (!rows.length || !rows.every(isPoint)) return;
        if (source.getCommentsInside(node).length) return;

        // Columns are the properties, in the order they first appear.
        const columns = [];
        for (const row of rows)
          for (const p of row.properties) {
            const name = source.getText(p.key);
            if (!columns.includes(name)) columns.push(name);
          }

        const cells = rows.map((row) =>
          columns.map((name) => {
            const p = row.properties.find((q) => source.getText(q.key) === name);
            return p ? source.getText(p) : "";
          }),
        );
        const width = columns.map((_, i) => Math.max(...cells.map((c) => c[i].length)) + 2);

        const lines = cells.map((row) => {
          const last = row.findLastIndex((cell) => cell);
          const text = row
            .slice(0, last + 1)
            .map((cell, i) => (i === last ? cell : (cell ? `${cell},` : "").padEnd(width[i])))
            .join("");
          return `${INDENT}{ ${text} },`;
        });
        const table = `[\n${lines.join("\n")}\n]`;

        if (source.getText(node) === table) return;
        context.report({ node, messageId: "align", fix: (fixer) => fixer.replaceText(node, table) });
      },
    };
  },
};
