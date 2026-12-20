// Ban DOM intrinsics in JSX — React Native has no host component for them.
//
// A lowercase JSX tag is a DOM element. On web it renders; on native it throws
// or silently does nothing, so every one of them quietly makes a screen
// web-only.
//
// Reported, never fixed: the right replacement is a judgement call (which
// primitive, what happens to href/src/controls, whether the children need
// wrapping in <Text>), and a mechanical swap would produce code that
// type-checks and then breaks on device.

/** Lowercase JSX names that are NOT DOM elements. */
const NOT_DOM = new Set([]);

/** `<div>` is a host element; `<View>` and `<Foo.Bar>` are components. */
function tagName(node) {
  const name = node.name;
  if (name.type !== "JSXIdentifier") return null; // JSXMemberExpression: <Foo.Bar>
  return /^[a-z]/.test(name.name) ? name.name : null;
}

/** @type {import('eslint').Rule.RuleModule} */
const rule = {
  meta: {
    type: "problem",
    docs: { description: "Disallow DOM elements in JSX; React Native has no host component for them." },
    schema: [
      {
        type: "object",
        properties: {
          // Tags to leave alone, e.g. in a file that is deliberately web-only.
          allow: { type: "array", items: { type: "string" } },
        },
        additionalProperties: false,
      },
    ],
    messages: {
      dom: "<{{tag}}> is a DOM element and does not exist on React Native.",
    },
  },

  create(context) {
    const allow = new Set(context.options[0]?.allow ?? []);

    // A module opening with the "use dom" directive is an Expo DOM component:
    // Metro bundles it for a webview and renders it as real DOM, so lowercase
    // tags are correct there. See https://docs.expo.dev/guides/dom-components/
    const body = context.sourceCode.ast.body;
    const isDomComponent = body.some(
      (statement) =>
        statement.type === "ExpressionStatement" &&
        statement.expression.type === "Literal" &&
        statement.expression.value === "use dom",
    );
    if (isDomComponent) return {};

    return {
      JSXOpeningElement(node) {
        const tag = tagName(node);
        if (!tag || allow.has(tag) || NOT_DOM.has(tag)) return;
        context.report({ node: node.name, messageId: "dom", data: { tag } });
      },
    };
  },
};

export default rule;
