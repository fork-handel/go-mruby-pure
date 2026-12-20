// An app manifest reads top-down: who the app is, what it does at startup,
// then everything it contributes.

const ORDER = ["appInfo", "initialize", "extensions"];

const keyName = (p) =>
  p.type === "Property" && p.key.type === "Identifier" ? p.key.name : null;

export default {
  meta: {
    type: "layout",
    docs: { description: "order an app manifest appInfo, initialize, extensions" },
    fixable: "code",
    schema: [],
    messages: { order: "An app manifest goes `appInfo`, `initialize`, `extensions`." },
  },

  create(context) {
    const source = context.sourceCode;

    return {
      ObjectExpression(node) {
        const names = node.properties.map(keyName);
        if (!names.includes("appInfo")) return;
        const known = names.filter((n) => ORDER.includes(n));
        const wanted = ORDER.filter((n) => known.includes(n));
        if (String(known) === String(wanted)) return;
        if (source.getCommentsInside(node).length) {
          context.report({ node, messageId: "order" });
          return;
        }

        const line = source.lines[node.loc.start.line - 1];
        const indent = line.slice(0, line.length - line.trimStart().length);
        const sorted = [...node.properties].sort(
          (a, b) => ORDER.indexOf(keyName(a)) - ORDER.indexOf(keyName(b)),
        );
        const body = sorted.map((p) => `${indent}  ${source.getText(p)},`).join("\n");
        context.report({
          node,
          messageId: "order",
          fix: (fixer) => fixer.replaceText(node, `{\n${body}\n${indent}}`),
        });
      },
    };
  },
};
