import { REPO_ROOT } from "./_root.mjs";
// A `Q.take(1)` observe unwraps the single record before returning it.
//
// Mattermost's single-record observers (app/queries/servers/user.ts
// `observeUser`, `file.ts` `observeFileById`) never hand back the query's
// array. They observe the one matched model:
//
//     query(Q.where('id', id), Q.take(1)).observe().pipe(
//         switchMap((result) => (result.length ? result[0].observe() : of$(undefined))),
//     );
//
// Returning `.observe()` / `.observeWithColumns(cols)` directly makes a
// singular `observe*` export an `Observable<Model[]>` — callers expecting
// the record get an array, and an absent row is indistinguishable from an
// empty one at the type the name promises. Model-level `.observe()` on
// `result[0]` is also what makes field changes (rename, disable) emit for
// the single record, so the unwrap is not just shaping: it is the tracking.
//
// Only chains with an explicit `Q.take(1)` are in scope. Plural list
// observers and value-mappers over a shared single-row query helper
// (`querySystemValue(...).observeWithColumns(['value'])`) have no `take(1)`
// in the chain and are not this rule's business.

const filenameOf = (context) => {
  const raw = String(context.filename ?? context.getFilename()).replaceAll("\\", "/");
  const cwd = String(REPO_ROOT).replace(/\/+$/, "");
  return raw.startsWith(`${cwd}/`) ? raw.slice(cwd.length + 1) : raw;
};

const OBSERVE_PROPS = new Set(["observe", "observeWithColumns"]);

/** Member-call property name of a CallExpression, or null. */
const memberProp = (node) =>
  node?.type === "CallExpression" &&
  node.callee?.type === "MemberExpression" &&
  !node.callee.computed &&
  node.callee.property?.type === "Identifier"
    ? node.callee.property.name
    : null;

/** Depth-first walk skipping parent/location noise. */
function walk(node, visit) {
  if (!node || typeof node !== "object") return;
  if (Array.isArray(node)) {
    for (const child of node) walk(child, visit);
    return;
  }
  if (typeof node.type !== "string") return;
  visit(node);
  for (const key of Object.keys(node)) {
    if (key === "parent" || key === "loc" || key === "range") continue;
    walk(node[key], visit);
  }
}

/** Does this subtree query exactly one row (`Q.take(1)`)? */
function hasTake1(node) {
  let found = false;
  walk(node, (child) => {
    if (found) return;
    if (
      memberProp(child) === "take" &&
      child.callee.object?.type === "Identifier" &&
      child.callee.object.name === "Q" &&
      child.arguments[0]?.type === "Literal" &&
      child.arguments[0].value === 1
    ) {
      found = true;
    }
  });
  return found;
}

/** Is `x[0].observe()` / `x[0].observeWithColumns(...)` — observing the unwrapped row? */
function isRowObserveCall(node) {
  if (!OBSERVE_PROPS.has(memberProp(node))) return false;
  const object = node.callee.object;
  return (
    object?.type === "MemberExpression" &&
    object.computed &&
    object.property?.type === "Literal" &&
    object.property.value === 0
  );
}

/**
 * The MM unwrap: a `switchMap` whose callback conditionally observes
 * `result[0]` (present row) with an `of$(…)` fallback (absent row).
 */
function hasSingleUnwrap(node) {
  let found = false;
  walk(node, (child) => {
    const isSwitchMap =
      child?.type === "CallExpression" &&
      ((child.callee.type === "Identifier" && child.callee.name === "switchMap") ||
        memberProp(child) === "switchMap");
    if (found || !isSwitchMap) return;
    walk(child.arguments[0], (inner) => {
      if (found || inner.type !== "ConditionalExpression") return;
      walk(inner.consequent, (branch) => {
        if (isRowObserveCall(branch)) found = true;
      });
      walk(inner.alternate, (branch) => {
        if (isRowObserveCall(branch)) found = true;
      });
    });
  });
  return found;
}

/** The returned expressions of a function body worth inspecting. */
function returnExpressions(fnNode) {
  const exprs = [];
  if (!fnNode.body) return exprs;
  if (fnNode.body.type !== "BlockStatement") return [fnNode.body];
  walk(fnNode.body, (node) => {
    if (node.type === "ReturnStatement" && node.argument) exprs.push(node.argument);
  });
  return exprs;
}

/** Named `observe*` functions: declarations and variable-bound arrows/functions. */
function observeFunctions(ast) {
  const fns = [];
  const consider = (name, node) => {
    if (name?.startsWith("observe") && node) fns.push({ name, node });
  };
  for (const stmt of ast.body) {
    if (stmt.type === "FunctionDeclaration") consider(stmt.id?.name, stmt);
    if (stmt.type === "VariableDeclaration") {
      for (const decl of stmt.declarations) {
        if (decl.id?.type === "Identifier") consider(decl.id.name, decl.init);
      }
    }
    if (stmt.type === "ExportNamedDeclaration" && stmt.declaration) {
      if (stmt.declaration.type === "FunctionDeclaration") {
        consider(stmt.declaration.id?.name, stmt.declaration);
      }
      if (stmt.declaration.type === "VariableDeclaration") {
        for (const decl of stmt.declaration.declarations) {
          if (decl.id?.type === "Identifier") consider(decl.id.name, decl.init);
        }
      }
    }
  }
  return fns;
}

export default {
  meta: {
    type: "problem",
    docs: {
      description:
        "a Q.take(1) observe in packages/core/queries unwraps the single record via switchMap(result.length ? result[0].observe() : of$(undefined)), as mattermost-mobile's observeUser/observeFileById do — never returns the query array from a singular observe*",
    },
    schema: [],
    messages: {
      unwrap:
        "`{{name}}` observes a `Q.take(1)` query but returns the array. Unwrap the single record the mattermost-mobile way — `switchMap((result) => (result.length ? result[0].observe() : of$(undefined)))` — so a singular observe* yields the model (or undefined), not Model[].",
    },
  },

  create(context) {
    const relative = filenameOf(context);
    if (!relative.includes("packages/core/queries/") || /\.(test|spec)\.[cm]?[jt]sx?$/.test(relative)) return {};

    return {
      Program(node) {
        for (const { name, node: fnNode } of observeFunctions(node)) {
          for (const expr of returnExpressions(fnNode)) {
            let observesSingle = false;
            walk(expr, (child) => {
              if (OBSERVE_PROPS.has(memberProp(child)) && hasTake1(child.callee.object)) {
                observesSingle = true;
              }
            });
            if (observesSingle && !hasSingleUnwrap(expr)) {
              context.report({ node: expr, messageId: "unwrap", data: { name } });
            }
          }
        }
      },
    };
  },
};
