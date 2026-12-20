// A hook that subscribes to a store narrows to the slice it returns first.
//
// The pattern comes from mattermost-mobile's hooks (app/hooks/teams_loading.ts,
// fetching_thread.ts): the store is a whole-state stream, the hook selects what
// its consumer renders, and `distinctUntilChanged` drops identical emissions
// before `setState`. `subject.subscribe(setState)` re-renders on every write,
// including writes that changed something the hook never returns.
//
// This checks the shape (`subscribe(setX)` must sit behind a chain containing
// a selector (`switchMap`/`map` to a slice) AND `distinctUntilChanged`).
// `distinctUntilChanged(shallowEqual)` alone still hands the whole state to
// setState on every write to anything in the store. Whole-state hooks for
// true singletons are exempted only via the `allowWholeState` option.

const isSetter = (node) => node.type === "Identifier" && /^set[A-Z]/.test(node.name);

const containsCall = (node, names) => {
  if (!node || typeof node !== "object") return false;
  if (Array.isArray(node)) return node.some((n) => containsCall(n, names));
  if (typeof node.type !== "string") return false;
  if (node.type === "CallExpression") {
    const callee = node.callee;
    const name = callee.type === "Identifier" ? callee.name
      : callee.type === "MemberExpression" && !callee.computed && callee.property.type === "Identifier"
        ? callee.property.name : undefined;
    if (name && names.has(name)) return true;
  }
  for (const key of Object.keys(node)) {
    if (key === "parent" || key === "loc" || key === "range") continue;
    if (containsCall(node[key], names)) return true;
  }
  return false;
};

const DISTINCT = new Set(["distinctUntilChanged"]);
const SELECTORS = new Set(["switchMap", "map", "pluck"]);

const rootIdentifier = (node) => {
  let cur = node;
  while (cur && (cur.type === "MemberExpression" || cur.type === "CallExpression")) {
    cur = cur.type === "MemberExpression" ? cur.object : cur.callee;
  }
  return cur?.type === "Identifier" ? cur.name : undefined;
};

export default {
  meta: {
    type: "problem",
    docs: { description: "hook subscriptions narrow before setState, as mattermost-mobile's hooks do" },
    schema: [{ type: "object", properties: { allowWholeState: { type: "array", items: { type: "string" } } }, additionalProperties: false }],
    messages: {
      narrow:
        "`subscribe({{name}})` hands the whole store state to setState. Select the slice this hook returns (`switchMap`/`map`) and add `distinctUntilChanged` before subscribing (see refs/mattermost-mobile/app/hooks/teams_loading.ts), or allowlist this store as a whole-state singleton in eslint.config.mjs.",
    },
  },

  create(context) {
    const filename = String(context.filename ?? context.getFilename()).replaceAll("\\", "/");
    if (!filename.includes("src/hooks/") || /\.(test|spec)\.[cm]?[jt]sx?$/.test(filename)) return {};
    const allowWholeState = new Set(context.options[0]?.allowWholeState ?? []);
    const allowedRoots = new Set();
    const allowedCallees = new Set();

    return {
      ImportDeclaration(node) {
        const base = node.source.value.split("/").pop()?.replace(/\.[cm]?[jt]sx?$/, "");
        if (!base || !allowWholeState.has(base)) return;
        for (const spec of node.specifiers) {
          allowedRoots.add(spec.local.name);
          allowedCallees.add(spec.local.name);
        }
      },
      // Per-key subjects arrive via a factory call (`const subject =
      // getAbilitiesSubject(serverUrl)`): the factory call is the selector.
      VariableDeclarator(node) {
        if (node.id?.type !== "Identifier") return;
        const init = node.init;
        if (init?.type !== "CallExpression") return;
        const name = init.callee.type === "Identifier" ? init.callee.name : undefined;
        if (name && allowedCallees.has(name)) allowedRoots.add(node.id.name);
      },
      CallExpression(node) {
        const callee = node.callee;
        if (callee.type !== "MemberExpression" || callee.computed) return;
        if (callee.property.type !== "Identifier" || callee.property.name !== "subscribe") return;
        const argument = node.arguments[0];
        if (!argument || !isSetter(argument)) return;
        if (allowedRoots.has(rootIdentifier(callee.object))) return;
        if (containsCall(callee.object, SELECTORS) && containsCall(callee.object, DISTINCT)) return;
        context.report({ node, messageId: "narrow", data: { name: argument.name } });
      },
    };
  },
};
