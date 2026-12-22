// One refresh path.
//
// Lico rotates refresh tokens: a second concurrent refresh with the same token
// fails and logs the user out. `src/init/token_refresh.ts` owns the single-flight
// refresh (`refreshServerToken`) for exactly that reason; any other module that
// calls `refresh()` from `@plaatfm/core/utils/oidc` reintroduces the race. Code that needs a
// fresh token calls `refreshServerToken(serverUrl)` instead (specs/02).

const ALLOWED = "src/init/token_refresh.ts";
const OIDC = /^@\/utils\/oidc(?:\/|$)/;

export default {
  meta: {
    type: "problem",
    docs: { description: "only token_refresh.ts may refresh an OIDC token" },
    schema: [],
    messages: {
      refresh:
        "Call `refreshServerToken(serverUrl)` from `@init/token_refresh`; `refresh()` here would race the single-flight refresh and spend a rotating token twice.",
    },
  },

  create(context) {
    const filename = String(context.filename ?? context.getFilename()).replaceAll("\\", "/");
    if (filename === ALLOWED || filename.endsWith(`/${ALLOWED}`) || /\.(test|spec)\.[cm]?[jt]sx?$/.test(filename)) return {};

    /** local name of a namespace import of the OIDC module */
    const namespaces = new Set();

    return {
      ImportDeclaration(node) {
        const source = node.source.value;
        if (typeof source !== "string" || !OIDC.test(source)) return;

        for (const specifier of node.specifiers) {
          if (specifier.type === "ImportSpecifier" && specifier.imported.type === "Identifier" && specifier.imported.name === "refresh") {
            context.report({ node: specifier, messageId: "refresh" });
          } else if (specifier.type === "ImportNamespaceSpecifier") {
            namespaces.add(specifier.local.name);
          }
        }
      },

      MemberExpression(node) {
        if (node.object.type !== "Identifier" || !namespaces.has(node.object.name)) return;
        const property = node.computed
          ? node.property.type === "Literal" ? node.property.value : undefined
          : node.property.type === "Identifier" ? node.property.name : undefined;
        if (property === "refresh") {
          context.report({ node, messageId: "refresh" });
        }
      },
    };
  },
};
