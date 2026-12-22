// A point names its id with a constant declared in the same file, and that
// constant is named after the id: dots and dashes become underscores. The
// string is written once.

import { constantName, isPoint, propertyNamed } from "./extension-point-nodes.mjs";

export default {
  meta: {
    type: "problem",
    docs: { description: "every extension point id is a constant, declared beside it" },
    schema: [],
    messages: {
      constant: "An extension point id is a constant declared in this file.",
      literal: "Declare `{{name}} = {{id}}` in this file and use it here.",
      unknown: "`{{name}}` is not declared in this file.",
      mismatch: "`{{name}}` holds {{value}}, so the constant is `{{expected}}`.",
    },
  },

  create(context) {
    const declared = new Map();

    return {
      "Program > VariableDeclaration > VariableDeclarator, Program > ExportNamedDeclaration > VariableDeclaration > VariableDeclarator"(
        node,
      ) {
        if (node.id.type === "Identifier" && node.init?.type === "Literal")
          declared.set(node.id.name, node.init.value);
      },

      "ObjectExpression:exit"(node) {
        if (!isPoint(node)) return;
        const id = propertyNamed(node, "id")?.value;
        if (!id) return;
        if (id.type === "Literal" && typeof id.value === "string") {
          context.report({
            node: id,
            messageId: "literal",
            data: { name: constantName(id.value), id: JSON.stringify(id.value) },
          });
          return;
        }
        if (id.type !== "Identifier") {
          context.report({ node: id, messageId: "constant" });
          return;
        }
        const value = declared.get(id.name);
        if (value === undefined) {
          context.report({ node: id, messageId: "unknown", data: { name: id.name } });
          return;
        }
        if (constantName(value) !== id.name)
          context.report({
            node: id,
            messageId: "mismatch",
            data: { name: id.name, value: JSON.stringify(value), expected: constantName(value) },
          });
      },
    };
  },
};
