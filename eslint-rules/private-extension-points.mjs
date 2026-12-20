// Extension points are private. An app names the point it fills with the id
// constant, so nothing imports the point object itself.

import { isPoint } from "./extension-point-nodes.mjs";

export default {
  meta: {
    type: "problem",
    docs: { description: "keep extension point definitions unexported" },
    schema: [],
    messages: { exported: "`{{name}}` is an extension point: keep it private and reference its id constant." },
  },

  create(context) {

    return {
      ExportNamedDeclaration(node) {
        if (node.declaration?.type !== "VariableDeclaration") return;
        for (const declarator of node.declaration.declarations) {
          if (!isPoint(declarator.init) || declarator.id.type !== "Identifier") continue;
          context.report({ node: declarator.id, messageId: "exported", data: { name: declarator.id.name } });
        }
      },
    };
  },
};
