// Deep links are resolved at launch and carried as route params.
//
// mattermost-mobile (`app/init/launch.ts` -> `app/routes/index.tsx`) reads
// `Linking.getInitialURL()`, decides the initial route, and passes the launch
// props through `propsToParams`. Its auth layouts are plain gates:
//
//     <Redirect href='/(unauthenticated)'/>   // no destination attached
//     <Redirect href='/(authenticated)/(home)'/>
//
// This rule keeps that shape: a layout must not smuggle a destination through
// a mutable module holder, and must not attach params to its gate redirect.

const REDIRECT_STORE = /^@\/store\/.*(?:pending|redirect)/i;

export default {
  meta: {
    type: "problem",
    docs: { description: "resolve deep links in launch, not in layouts or module holders" },
    schema: [],
    messages: {
      layoutParams:
        "An auth-gate layout redirects plainly; resolve deep links in `@init/launch` and carry them as route params.",
      redirectStore:
        "Do not keep navigation intent in a module store (`{{source}}`); use launch props/route params like mattermost-mobile's `app/init/launch.ts`.",
    },
  },

  create(context) {
    const filename = String(context.filename ?? context.getFilename()).replaceAll("\\", "/");
    const isLayout = /\/_layout\.tsx?$/.test(filename);
    const isTest = /\.(test|spec)\.[cm]?[jt]sx?$/.test(filename);

    return {
      JSXOpeningElement(node) {
        if (!isLayout || node.name.type !== "JSXIdentifier" || node.name.name !== "Redirect") return;
        const href = node.attributes.find(
          (attr) => attr.type === "JSXAttribute" && attr.name.type === "JSXIdentifier" && attr.name.name === "href",
        );
        if (!href || href.value?.type !== "JSXExpressionContainer") return;
        const expression = href.value.expression;
        if (expression.type !== "ObjectExpression") return;
        const params = expression.properties.find(
          (prop) => prop.type === "Property" && prop.key.type === "Identifier" && prop.key.name === "params",
        );
        if (params) {
          context.report({ node: params, messageId: "layoutParams" });
        }
      },

      ImportDeclaration(node) {
        if (isTest || typeof node.source.value !== "string") return;
        if (REDIRECT_STORE.test(node.source.value)) {
          context.report({ node, messageId: "redirectStore", data: { source: node.source.value } });
        }
      },
    };
  },
};
