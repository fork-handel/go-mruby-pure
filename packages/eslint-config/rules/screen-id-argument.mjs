// Ids, not paths (specs/11 N3 / P8).
//
// The adapter resolves a screen id to a path. Passing a path literal -- or
// erasing the id type with `as never` -- type-checks only by accident and
// silently breaks id->path resolution. `AvailableScreens` makes the union a
// type error; this rule makes the remaining escape hatches a lint error too.

import { filenameOf, isTestFile } from "./_navigation.mjs";

/** first function -> index of the screen argument */
const ADAPTER_FUNCTIONS = new Map([
  ["navigateToScreen", 0],
  ["getExpoRouterPath", 0],
  ["dismissAllRoutesAndPopToScreen", 0],
  ["navigateToScreenWithBaseRoute", 1],
]);

const STORE_FUNCTIONS = new Set([
  "isScreenInStack",
  "waitUntilScreenHasLoaded",
  "waitUntilScreenIsTop",
  "waitUntilScreensIsRemoved",
]);

function isNeverCast(node) {
  return node.type === "TSAsExpression" && node.typeAnnotation.type === "TSNeverKeyword";
}

export default {
  meta: {
    type: "problem",
    docs: { description: "pass screen ids from the registry, never paths or `as never`" },
    schema: [],
    messages: {
      literal:
        "Pass a screen id (`Screens.X`), not a path string: the adapter resolves the id to a path.",
      asNever:
        "Do not erase the screen id type with `as never`; register the screen in `src/constants/screens.ts`.",
    },
  },

  create(context) {
    const filename = filenameOf(context);
    if (isTestFile(filename)) return {};

    const adapterNames = new Map();
    const storeNames = new Set();

    const check = (arg, argIndex) => {
      if (!arg) return;

      let node = arg;
      while (node.type === "TSAsExpression") {
        if (isNeverCast(node)) {
          context.report({ node, messageId: "asNever" });
          return;
        }
        node = node.expression;
      }

      if (node.type === "Literal" && typeof node.value === "string") {
        context.report({ node, messageId: "literal" });
        return;
      }
      if (node.type === "TemplateLiteral") {
        context.report({ node, messageId: "literal" });
      }
      // Identifiers and member expressions (`Screens.X`) are the good shape.
    };

    return {
      ImportDeclaration(node) {
        if (node.source.value === "@plaatfm/core/utils/navigation") {
          for (const spec of node.specifiers) {
            if (spec.type !== "ImportSpecifier") continue;
            const imported = spec.imported.name ?? spec.imported.value;
            if (ADAPTER_FUNCTIONS.has(imported)) {
              adapterNames.set(spec.local.name, ADAPTER_FUNCTIONS.get(imported));
            }
          }
        }
        if (node.source.value === "@plaatfm/core/store/navigation_store") {
          for (const spec of node.specifiers) {
            if (spec.type !== "ImportSpecifier") continue;
            const imported = spec.imported.name ?? spec.imported.value;
            if (imported === "NavigationStore") storeNames.add(spec.local.name);
          }
        }
      },

      CallExpression(node) {
        if (node.callee.type === "Identifier" && adapterNames.has(node.callee.name)) {
          check(node.arguments[adapterNames.get(node.callee.name)], adapterNames.get(node.callee.name));
          return;
        }
        if (
          node.callee.type === "MemberExpression" &&
          !node.callee.computed &&
          node.callee.object.type === "Identifier" &&
          storeNames.has(node.callee.object.name) &&
          node.callee.property.type === "Identifier" &&
          STORE_FUNCTIONS.has(node.callee.property.name)
        ) {
          check(node.arguments[0], 0);
        }
      },
    };
  },
};
