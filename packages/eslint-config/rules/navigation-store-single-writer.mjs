// The stack store mirrors the navigator and nothing else.
//
// specs/11 N9 / P9. `navigation_store.ts` is written by the root layout's
// `navigationRef` listener and read by the adapter; shell/UI state (current
// route, viewing, the viewer's close action) lives in `route_store.ts`. The
// rule enforces both halves: who may import the store, and what it may export.

import { filenameOf, isTestFile, NAVIGATION_STORE } from "./_navigation.mjs";

const ROOT_LAYOUT = "src/app/_layout.tsx";
const ADAPTER = "packages/core/utils/navigation.ts";

const ALLOWED_IMPORTERS = new Set([ROOT_LAYOUT, ADAPTER, NAVIGATION_STORE]);

/** Names that belong to route_store.ts, not the navigator mirror. */
const ROUTE_STATE_EXPORTS = new Set([
  "setRoute",
  "setViewing",
  "viewerClose",
  "getNavigation",
  "observeRoute",
  "resetRouteState",
  "subject",
]);

export default {
  meta: {
    type: "problem",
    docs: { description: "keep navigation_store a single-writer navigator mirror" },
    schema: [],
    messages: {
      importer:
        "`@plaatfm/core/store/navigation_store` is for the root layout and the adapter; use `@plaatfm/core/store/route_store` (`useNavigation`) for shell state.",
      export:
        "`{{name}}` is shell/UI state; export it from `@plaatfm/core/store/route_store`, not the navigator mirror.",
    },
  },

  create(context) {
    const filename = filenameOf(context);
    if (isTestFile(filename)) return {};

    return {
      ImportDeclaration(node) {
        if (node.source.value !== "@plaatfm/core/store/navigation_store") return;
        if (ALLOWED_IMPORTERS.has(filename)) return;
        context.report({ node, messageId: "importer" });
      },

      ExportNamedDeclaration(node) {
        if (filename !== NAVIGATION_STORE) return;
        for (const spec of node.specifiers) {
          const name = spec.exported.name ?? spec.exported.value;
          if (ROUTE_STATE_EXPORTS.has(name)) {
            context.report({ node: spec, messageId: "export", data: { name } });
          }
        }
        const declaration = node.declaration;
        if (!declaration) return;
        const names = [];
        if (declaration.type === "VariableDeclaration") {
          for (const item of declaration.declarations) {
            if (item.id.type === "Identifier") names.push(item.id.name);
          }
        } else if (declaration.id?.type === "Identifier") {
          names.push(declaration.id.name);
        }
        for (const name of names) {
          if (ROUTE_STATE_EXPORTS.has(name)) {
            context.report({ node: declaration, messageId: "export", data: { name } });
          }
        }
      },
    };
  },
};
