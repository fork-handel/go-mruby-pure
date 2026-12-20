// A group index redirect must preserve the params it was opened with.
//
// specs/11 P7. `<Redirect href="/somewhere" />` drops every query param, so a
// deep link (or a push carrying JSON props) loses its payload at the group
// boundary. The safe shape is:
//
//     const params = useLocalSearchParams();
//     return <Redirect href={{pathname: "/somewhere", params}} />;
//
// Only `index.tsx` is checked: auth gates in `_layout.tsx` intentionally
// redirect without params.

import { filenameOf, isTestFile } from "./_navigation.mjs";

function keyName(key) {
  if (key.type === "Identifier") return key.name;
  if (key.type === "Literal") return String(key.value);
  return undefined;
}

function findVariable(scope, name) {
  for (let current = scope; current; current = current.upper) {
    const variable = current.set.get(name);
    if (variable) return variable;
  }
  return undefined;
}

export default {
  meta: {
    type: "problem",
    docs: { description: "preserve params through an index redirect" },
    schema: [],
    messages: {
      stringHref:
        "An index redirect must forward params: pass an object href with `pathname` and `params` from `useLocalSearchParams()`.",
      missingParams:
        "`href` has a pathname but no `params`; the params of the incoming route are dropped.",
      paramsSource:
        "`params` must come from `useLocalSearchParams()`, or it is not the route's params.",
    },
  },

  create(context) {
    const filename = filenameOf(context);
    if (!/(^|\/)index\.tsx$/.test(filename) || isTestFile(filename)) return {};

    const paramsHooks = new Set();

    return {
      ImportDeclaration(node) {
        if (node.source.value !== "expo-router") return;
        for (const spec of node.specifiers) {
          if (spec.type !== "ImportSpecifier") continue;
          const imported = spec.imported.name ?? spec.imported.value;
          if (imported === "useLocalSearchParams") paramsHooks.add(spec.local.name);
        }
      },

      JSXOpeningElement(node) {
        if (node.name.type !== "JSXIdentifier" || node.name.name !== "Redirect") return;
        const href = node.attributes.find(
          (attr) => attr.type === "JSXAttribute" && attr.name.type === "JSXIdentifier" && attr.name.name === "href",
        );
        if (!href?.value) return;

        const value = href.value;
        if (value.type === "Literal") {
          context.report({ node: href, messageId: "stringHref" });
          return;
        }
        if (value.type !== "JSXExpressionContainer") return;

        const expression = value.expression;
        if (expression.type === "Literal" || expression.type === "TemplateLiteral") {
          context.report({ node: href, messageId: "stringHref" });
          return;
        }
        if (expression.type !== "ObjectExpression") return;

        const properties = expression.properties.filter((prop) => prop.type === "Property");
        const hasPathname = properties.some((prop) => keyName(prop.key) === "pathname");
        if (!hasPathname) return;

        const params = properties.find((prop) => keyName(prop.key) === "params");
        if (!params) {
          context.report({ node: href, messageId: "missingParams" });
          return;
        }
        if (params.value.type !== "Identifier") return;

        const variable = findVariable(context.sourceCode.getScope(params), params.value.name);
        const init = variable?.defs?.[0]?.node?.init;
        if (
          !(
            init?.type === "CallExpression" &&
            init.callee.type === "Identifier" &&
            paramsHooks.has(init.callee.name)
          )
        ) {
          context.report({ node: params.value, messageId: "paramsSource" });
        }
      },
    };
  },
};
