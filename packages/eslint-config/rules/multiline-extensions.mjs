// An extension definition is written out in full: one property per line, all
// the way down, and one entry per line in every array it holds.
//
// AUTOFIXABLE. Arrays containing comments are left alone so the fixer can't
// eat them.

import { propertyNamed } from "./extension-point-nodes.mjs";

const isExtension = (node) =>
  node?.type === "ObjectExpression" && !!propertyNamed(node, "extensionPointIds");

export default {
  meta: {
    type: "layout",
    docs: { description: "write extension definitions out, one property per line" },
    fixable: "whitespace",
    schema: [],
    messages: { multiline: "Write this extension out: one property per line, one entry per line." },
  },

  create(context) {
    const source = context.sourceCode;

    /** Objects and multi-entry arrays go one member per line; leaves stay put. */
    const render = (node, indent) => {
      const inner = `${indent}  `;
      if (node.type === "ObjectExpression" && node.properties.length) {
        if (node.properties.some((p) => p.type !== "Property" || p.method || p.computed))
          return source.getText(node);
        const body = node.properties
          .map((p) => `${inner}${source.getText(p.key)}: ${render(p.value, inner)},`)
          .join("\n");
        return `{\n${body}\n${indent}}`;
      }
      if (node.type === "ArrayExpression" && node.elements.length > 1) {
        if (node.elements.some((el) => !el || el.type === "SpreadElement"))
          return source.getText(node);
        const body = node.elements.map((el) => `${inner}${render(el, inner)},`).join("\n");
        return `[\n${body}\n${indent}]`;
      }
      return source.getText(node);
    };

    return {
      ArrayExpression(array) {
        if (!array.elements.some(isExtension)) return;
        if (source.getCommentsInside(array).length) return;

        const line = source.lines[array.loc.start.line - 1];
        const indent = line.slice(0, line.length - line.trimStart().length);
        const text = render(array, indent);
        if (source.getText(array) === text) return;

        context.report({
          node: array,
          messageId: "multiline",
          fix: (fixer) => fixer.replaceText(array, text),
        });
      },
    };
  },
};
