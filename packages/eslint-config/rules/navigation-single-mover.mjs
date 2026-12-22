// One mover: imperative navigation goes through `@plaatfm/core/utils/navigation`.
//
// specs/11 N2/P10. `router.push('/files/...')` at a call site bypasses the
// adapter, so it also bypasses id->path resolution and the param codec. This
// rule reports the `router` import (the fix is to call an adapter helper) and
// any mover method reached through `useRouter()` or a namespace import.
//
// Declarative navigation is not movement in this sense and stays allowed:
// `<Link>`, `<Redirect>`, `usePathname`, `useLocalSearchParams`, and a
// navigator's own `navigation.navigate` in `_layout.tsx`.

import { ADAPTER, filenameOf, isTestFile } from "./_navigation.mjs";

const MOVERS = new Set([
  "push",
  "replace",
  "back",
  "dismiss",
  "dismissAll",
  "dismissTo",
  "setParams",
  "navigate",
]);

export default {
  meta: {
    type: "problem",
    docs: { description: "route imperative navigation through the adapter in packages/core/utils/navigation.ts" },
    schema: [],
    messages: {
      routerImport:
        "Import a helper from `@plaatfm/core/utils/navigation` instead of expo-router's `router` singleton.",
      routerCall:
        "Navigation goes through `@plaatfm/core/utils/navigation`; do not call `{{method}}` on a router directly.",
    },
  },

  create(context) {
    const filename = filenameOf(context);
    if (filename === ADAPTER || isTestFile(filename)) return {};

    // Identifiers bound to a router we did not already report at the import.
    const routerLike = new Set();
    const namespaces = new Set();

    const isRouterObject = (node) => {
      if (node.type === "Identifier") return routerLike.has(node.name);
      if (
        node.type === "CallExpression" &&
        node.callee.type === "Identifier" &&
        node.callee.name === "useRouter"
      ) {
        return true;
      }
      return false;
    };

    return {
      ImportDeclaration(node) {
        if (node.source.value !== "expo-router") return;
        for (const spec of node.specifiers) {
          if (spec.type === "ImportNamespaceSpecifier") {
            namespaces.add(spec.local.name);
            continue;
          }
          if (spec.type !== "ImportSpecifier") continue;
          const imported = spec.imported.name ?? spec.imported.value;
          if (imported === "router") {
            // Report once at the import; fixing it removes every call below.
            context.report({ node: spec, messageId: "routerImport" });
          }
        }
      },

      VariableDeclarator(node) {
        if (node.id.type !== "Identifier" || node.init?.type !== "CallExpression") return;
        if (node.init.callee.type !== "Identifier" || node.init.callee.name !== "useRouter") return;
        routerLike.add(node.id.name);
      },

      MemberExpression(node) {
        if (node.computed || node.property.type !== "Identifier") return;
        const method = node.property.name;
        if (!MOVERS.has(method)) return;

        let isRouter = isRouterObject(node.object);
        if (
          !isRouter &&
          node.object.type === "MemberExpression" &&
          !node.object.computed &&
          node.object.object.type === "Identifier" &&
          namespaces.has(node.object.object.name) &&
          node.object.property.type === "Identifier" &&
          node.object.property.name === "router"
        ) {
          isRouter = true;
        }
        if (!isRouter) return;

        // The navigator owns `navigation.navigate` in its own layout.
        if (method === "navigate" && /\/_layout\.tsx$/.test(filename)) return;

        context.report({ node: node.property, messageId: "routerCall", data: { method } });
      },
    };
  },
};
