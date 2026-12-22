// `extensions:` / `extensionPoints:` take the real array, written where it is
// read. A variable pointing elsewhere hides what an app actually contributes.
//
// Only bare references are flagged; an array built by an expression (a .map
// over a claims table, say) is not something you can write out by hand.

const KEYS = new Set(["extensions", "extensionPoints"]);

const keyName = (node) =>
  node.key.type === "Identifier" ? node.key.name : node.key.type === "Literal" ? node.key.value : null;

export default {
  meta: {
    type: "problem",
    docs: { description: "write extension definitions inline, not behind a variable" },
    schema: [],
    messages: {
      inline: "Write the `{{key}}` array here instead of referencing `{{ref}}`.",
      spread: "Write the extensions out here. `{{ref}}` hides what this app contributes.",
      call:   "Write the extensions out here, not as the result of `{{ref}}`.",
    },
  },

  create(context) {
    const source = context.sourceCode;

    return {
      Property(node) {
        const key = keyName(node);
        if (!KEYS.has(key) || node.parent.type !== "ObjectExpression") return;
        const { value } = node;
        if (value.type === "ArrayExpression") {
          for (const el of value.elements) {
            if (el?.type === "SpreadElement")
              context.report({ node: el, messageId: "spread", data: { ref: source.getText(el.argument) } });
            else if (el?.type === "CallExpression")
              context.report({ node: el, messageId: "call", data: { ref: source.getText(el.callee) } });
          }
          return;
        }
        if (value.type !== "Identifier" && value.type !== "MemberExpression") return;
        context.report({
          node: value,
          messageId: "inline",
          data: { key, ref: source.getText(value) },
        });
      },
    };
  },
};
