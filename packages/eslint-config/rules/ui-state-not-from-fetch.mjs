import { REPO_ROOT } from "./_root.mjs";
// Screens render observables; a fetch result is for error branching only.
//
// Mattermost's boundary pattern: entry/login/reconnect actions sync the
// database (prepare* + batchRecords), screens subscribe via
// `withObservables` → `observe*` queries, and the return value of a fetch
// action is inspected for `{error}` — never copied into component state.
// `setState(res.drives)` inverts the doorway: the screen snapshots one
// fetch payload while every other surface observes the database the same
// fetch just wrote, so the two diverge on the next write (an SSE-triggered
// resync, another screen's action) and the snapshot screen stays stale
// until remount or a manual refetch.
//
// Scope is UI files (app routes, components, hooks, extension
// routes/components/screens). Only DB-syncing remote fetches are tracked
// (the FETCH_SYNC_PROPS map below); transient server searches
// (`fetchUsers`/`fetchGroups`/`fetchActivities`) and non-syncing fetches
// (bytes, fonts) legitimately feed local state and are not tracked.
//
// Tracking is per returned property: `fetchPermissions` syncs `permissions`
// but its `roles` (the allowed-roles set for the resource) has no table, so
// `setRoles(permRes.roles)` stays legal while `setRoles(rolesRes.roleDefinitions)`
// does not. The `error` property is never synced data — `setError(res.error)`
// is error branching and always legal.

const UI_FILE =
  /^src\/(?:app|components|hooks|context)\/|^src\/extensions\/[^/]+\/(?:components|routes|screens)\/|^src\/extension-system\/.*\/(?:components|routes)\//;
const REMOTE_ACTIONS = /^@\/?commands\//;

/** Remote fetch actions that sync a collection/record to the database, by their synced result property. `null` = every property except `error`. */
const FETCH_SYNC_PROPS = {
  fetchDrives: new Set(["drives"]),
  fetchAllDrives: new Set(["drives"]),
  fetchDriveById: new Set(["drive"]),
  fetchPermissions: new Set(["permissions"]),
  fetchRoleDefinitions: new Set(["roleDefinitions"]),
  fetchMe: new Set(["user"]),
  fetchUserById: new Set(["user"]),
  fetchGroupById: new Set(["group"]),
  fetchGroupMembers: new Set(["members"]),
  fetchApplications: new Set(["applications"]),
  fetchApplicationById: new Set(["application"]),
  fetchTags: new Set(["tags"]),
  fetchDriveItem: null,
  fetchResourcesByPath: null,
  fetchTrash: null,
  fetchFavorites: null,
  fetchSharedWithMe: null,
  fetchSharedByMe: null,
};

const filenameOf = (context) => {
  const raw = String(context.filename ?? context.getFilename()).replaceAll("\\", "/");
  const cwd = String(REPO_ROOT).replace(/\/+$/, "");
  return raw.startsWith(`${cwd}/`) ? raw.slice(cwd.length + 1) : raw;
};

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

/** Binding identifiers under a pattern (destructuring-aware). */
function bindingNames(pattern, out = []) {
  if (!pattern) return out;
  if (pattern.type === "Identifier") out.push(pattern.name);
  if (pattern.type === "ArrayPattern") {
    for (const el of pattern.elements) bindingNames(el, out);
  }
  if (pattern.type === "ObjectPattern") {
    for (const prop of pattern.properties) {
      if (prop.type === "RestElement") bindingNames(prop.argument, out);
      else bindingNames(prop.value, out);
    }
  }
  if (pattern.type === "RestElement") bindingNames(pattern.argument, out);
  if (pattern.type === "AssignmentPattern") bindingNames(pattern.left, out);
  return out;
}

export default {
  meta: {
    type: "problem",
    docs: {
      description:
        "in UI files a useState setter is never fed a DB-syncing remote fetch's synced result property (mattermost-mobile: screens render observe* over the database, fetch returns are for error branching only)",
    },
    schema: [],
    messages: {
      fromFetch:
        "`{{setter}}` is fed `{{source}}` from a remote fetch result. Screens render the database, not a fetch payload: fire the fetch as a sync trigger (default fetchOnly=false) and read the rows through an observe* query via withObservables. The fetch return is for `{error}` branching only.",
    },
  },

  create(context) {
    const relative = filenameOf(context);
    if (!UI_FILE.test(relative)) return {};
    if (/\.(test|spec)\.[cm]?[jt]sx?$/.test(relative)) return {};

    const fetchLocals = new Map(); // local -> imported fetch name
    const setters = new Set();
    // name -> Set of synced props, or "*" (the binding itself is a synced prop/value), or null (any non-error prop)
    const derived = new Map();
    const reported = new Set();

    const isTrackedCall = (node) =>
      node?.type === "CallExpression" &&
      node.callee?.type === "Identifier" &&
      fetchLocals.has(node.callee.name);

    /** Tracked fetch calls in a subtree: [{imported, node}] */
    const trackedCallsIn = (node) => {
      const calls = [];
      walk(node, (child) => {
        if (isTrackedCall(child)) calls.push({ imported: fetchLocals.get(child.callee.name), node: child });
      });
      return calls;
    };

    const propsFor = (imported) => (imported in FETCH_SYNC_PROPS ? FETCH_SYNC_PROPS[imported] : undefined);

    /** Does this subtree reference a derived binding's synced data? */
    const referencesSynced = (node) => {
      let found = null;
      const search = (current) => {
        if (found || !current || typeof current !== "object") return;
        if (Array.isArray(current)) {
          for (const child of current) search(child);
          return;
        }
        if (typeof current.type !== "string") return;
        if (
          current.type === "MemberExpression" &&
          current.object?.type === "Identifier" &&
          derived.has(current.object.name)
        ) {
          const props = derived.get(current.object.name);
          const propName = !current.computed
            ? current.property?.name
            : current.property?.type === "Literal"
              ? String(current.property.value)
              : null;
          if (props === "*" || (props === null ? propName !== "error" : propName !== null && props.has(propName))) {
            found = current.object.name;
            return;
          }
          // Non-synced property (e.g. permRes.roles, res.error): the object
          // identifier alone is not a synced reference; keep searching the
          // rest of the expression.
          search(current.computed ? current.property : null);
          return;
        }
        if (
          current.type === "BinaryExpression" &&
          (current.operator === "in" || current.operator === "instanceof")
        ) {
          // `'error' in result` is a guard, not data consumption.
          search(current.left);
          return;
        }
        if (current.type === "Identifier" && derived.has(current.name)) {
          found = current.name;
          return;
        }
        for (const key of Object.keys(current)) {
          if (key === "parent" || key === "loc" || key === "range") continue;
          search(current[key]);
        }
      };
      search(node);
      return found;
    };

    /** Record derived bindings introduced by `pattern = init` (or a .then parameter). */
    const trackBindings = (pattern, init) => {
      if (!pattern || !init) return;
      const calls = trackedCallsIn(init);
      if (!calls.length) return;

      if (pattern.type === "Identifier") {
        derived.set(pattern.name, calls.length === 1 ? propsFor(calls[0].imported) : null);
        return;
      }
      if (pattern.type === "ObjectPattern") {
        // const {permissions} = await fetchPermissions(...) — the binding IS the synced prop.
        const props = calls.length === 1 ? propsFor(calls[0].imported) : null;
        for (const prop of pattern.properties) {
          const syncedProp =
            prop.type === "Property" && !prop.computed ? prop.key?.name ?? prop.key?.value : null;
          for (const name of bindingNames(prop.value ?? prop.argument)) {
            derived.set(name, props === null || (syncedProp != null && props.has(syncedProp)) ? "*" : new Set());
          }
        }
        return;
      }
      if (pattern.type === "ArrayPattern") {
        // const [permRes, rolesRes] = await Promise.all([fetchPermissions(...), fetchRoleDefinitions(...)])
        let elements = null;
        walk(init, (child) => {
          if (
            !elements &&
            child.type === "CallExpression" &&
            child.callee?.type === "MemberExpression" &&
            child.callee.object?.name === "Promise" &&
            child.callee.property?.name === "all" &&
            child.arguments[0]?.type === "ArrayExpression"
          ) {
            elements = child.arguments[0].elements;
          }
        });
        pattern.elements.forEach((el, i) => {
          if (!el) return;
          const call = elements?.[i] && trackedCallsIn(elements[i])[0];
          const props = call ? propsFor(call.imported) : calls.length === 1 ? propsFor(calls[0].imported) : null;
          if (!call && !elements) return;
          for (const name of bindingNames(el)) derived.set(name, props);
        });
      }
    };

    return {
      ImportDeclaration(node) {
        if (node.importKind === "type") return;
        if (!REMOTE_ACTIONS.test(node.source?.value ?? "")) return;
        for (const specifier of node.specifiers) {
          const imported = specifier.imported?.name ?? specifier.imported?.value;
          if (typeof imported === "string" && imported in FETCH_SYNC_PROPS && specifier.local?.name) {
            fetchLocals.set(specifier.local.name, imported);
          }
        }
      },

      VariableDeclarator(node) {
        const init = node.init;
        if (
          init?.type === "CallExpression" &&
          init.callee?.type === "Identifier" &&
          init.callee.name === "useState" &&
          node.id?.type === "ArrayPattern"
        ) {
          const setter = node.id.elements[1];
          if (setter?.type === "Identifier") setters.add(setter.name);
          return;
        }
        trackBindings(node.id, init);
      },

      AssignmentExpression(node) {
        if (node.left?.type === "Identifier") trackBindings(node.left, node.right);
      },

      CallExpression(node) {
        // Promise.all([...fetch...]).then(([, rolesRes]) => ...) — parameters
        // of a .then over a tracked fetch (directly or via Promise.all) are derived.
        if (
          node.callee?.type === "MemberExpression" &&
          !node.callee.computed &&
          node.callee.property?.name === "then" &&
          node.arguments[0]
        ) {
          const objectCalls = trackedCallsIn(node.callee.object);
          if (objectCalls.length) {
            const param = node.arguments[0].params?.[0];
            // Reuse the init-binding logic against the Promise.all shape.
            trackBindings(param, node.callee.object);
          }
        }

        if (node.callee?.type !== "Identifier" || !setters.has(node.callee.name)) return;
        if (reported.has(node)) return;
        const source = referencesSynced(node.arguments[0]);
        if (source) {
          reported.add(node);
          context.report({
            node: node.arguments[0],
            messageId: "fromFetch",
            data: { setter: node.callee.name, source },
          });
        }
      },
    };
  },
};
