// Classes come from the class map, never from the component.
//
// The map is what a framed app is handed so it can build the same widget. A
// class written here instead is one the app never sees, and the two renderings
// drift apart silently -- the component still looks right, so nothing fails.
//
// Reported, never fixed: moving a class into the map means naming the part it
// belongs to, and only the person reading the JSX knows whether a box is the
// body, the prefix or the badge.

/** A literal that is styling rather than an id, a role or a name. */
const CLASSY =
  /(^|\s)(-?[a-z][a-z0-9-]*:)*-?(flex|grid|block|hidden|items|justify|self|content|place|gap|space|[mp][xytrbls]?|w|h|min|max|size|inset|top|right|bottom|left|z|col|row|order|basis|grow|shrink|text|font|leading|tracking|align|whitespace|break|truncate|list|bg|from|via|to|border|divide|outline|ring|shadow|opacity|rounded|overflow|object|aspect|cursor|select|resize|scroll|snap|touch|will|transition|duration|ease|delay|animate|transform|translate|rotate|scale|skew|origin|accent|fill|stroke|sr|not|group|peer|absolute|relative|fixed|sticky|static|invisible|visible|tabular)(-|$|\/)/;

const looksLikeClasses = (value) => typeof value === "string" && CLASSY.test(value);

/** @type {import('eslint').Rule.RuleModule} */
const rule = {
  meta: {
    type: "problem",
    docs: { description: "Disallow class literals in adw/gtk components; they belong in classes.json." },
    schema: [],
    messages: {
      inline: "Class literals belong in classes.json, not in the component: {{value}}",
    },
  },

  create(context) {
    const report = (node, value) =>
      context.report({
        node,
        messageId: "inline",
        data: { value: value.length > 48 ? `${value.slice(0, 45)}...` : value },
      });

    return {
      // className="flex-row …"
      JSXAttribute(node) {
        if (node.name.name !== "className") return;
        if (node.value?.type !== "Literal") return;
        if (!looksLikeClasses(node.value.value)) return;
        report(node.value, node.value.value);
      },

      // cn("flex-row …"), and the same inside a ternary or template hole
      CallExpression(node) {
        if (node.callee.name !== "cn") return;

        for (const argument of node.arguments) {
          const literals = [];
          const walk = (n) => {
            if (!n || typeof n !== "object") return;
            if (n.type === "Literal" || n.type === "StringLiteral") literals.push(n);
            if (n.type === "ConditionalExpression") [n.consequent, n.alternate].forEach(walk);
            if (n.type === "LogicalExpression") [n.left, n.right].forEach(walk);
            if (n.type === "TemplateLiteral") n.quasis.forEach((q) => {
              if (looksLikeClasses(q.value.cooked)) literals.push({ ...q, value: q.value.cooked });
            });
          };
          walk(argument);

          for (const literal of literals) {
            const value = typeof literal.value === "string" ? literal.value : literal.value?.cooked;
            if (looksLikeClasses(value)) report(literal, value);
          }
        }
      },
    };
  },
};

export default rule;
