// `useExtensionPoint` hands back every extension type at the point. Taking the
// one you want by name at the call says which it is.

const HOOK = "useExtensionPoint";

export default {
  meta: {
    type: "problem",
    docs: { description: "destructure the result of useExtensionPoint" },
    schema: [],
    messages: { destructure: `Destructure \`${HOOK}\`: \`const { sidebarNav } = ${HOOK}(POINT);\`` },
  },

  create(context) {
    return {
      CallExpression(node) {
        if (node.callee.type !== "Identifier" || node.callee.name !== HOOK) return;
        const { parent } = node;
        if (parent.type === "VariableDeclarator" && parent.id.type === "ObjectPattern") return;
        context.report({ node, messageId: "destructure" });
      },
    };
  },
};
