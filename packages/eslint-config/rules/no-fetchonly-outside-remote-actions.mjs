import { REPO_ROOT } from "./_root.mjs";
// `fetchOnly=true` is action-layer composition, never a screen's data mode.
//
// Mattermost's remote actions take `fetchOnly = false` by default: the
// boundary callers (entry/login/reconnect, and screens firing sync triggers)
// store to the database via prepare* + batchRecords and render observe*
// results. `true` appears only *inside* `packages/core/commands/remote/**`, where a
// parent action fetches transiently to decide and then stores the payload
// itself in one batch — `retryInitialTeamAndChannel` fetching config/
// preferences/teams with `true`, selecting the default team/channel, then
// `prepareMyPreferences`/`prepareMyTeams`/`batchRecords`; `fetchRolesIfNeeded`
// diffing against `queryRoles(database).fetch()` before fetching only the
// missing names; `fetchPostAuthors(…, true)` whose caller batches authors
// together with posts. Even lookups live there: a remote action calls
// `fetchChannelByName(…, true)` to decide create-vs-join.
//
// Passing `true` from a screen/component inverts all of that: the payload
// never reaches the database and the caller renders fetch state instead of
// an observable. Move the lookup behind a semantic remote action (which may
// pass `true` internally) and let the screen observe the synced rows.

const ALLOWED_ZONE = /^packages\/core\/commands\/remote\//;
const REMOTE_ACTIONS = /^@\/?commands\/remote\//;

const filenameOf = (context) => {
  const raw = String(context.filename ?? context.getFilename()).replaceAll("\\", "/");
  const cwd = String(REPO_ROOT).replace(/\/+$/, "");
  return raw.startsWith(`${cwd}/`) ? raw.slice(cwd.length + 1) : raw;
};

export default {
  meta: {
    type: "problem",
    docs: {
      description:
        "fetchOnly=true (trailing literal true on a remote fetch* action) is confined to packages/core/commands/remote/**, where a parent action fetches transiently and stores the payload itself (mattermost-mobile retryInitialTeamAndChannel/fetchRolesIfNeeded); screens sync with the default false and render observe* results",
    },
    schema: [],
    messages: {
      fetchOnly:
        "`{{name}}(…, true)` passes fetchOnly=true outside `packages/core/commands/remote/`. Fetching without storing is action-layer composition in mattermost-mobile (the parent action decides, then prepare*/batchRecords stores it itself); at the screen boundary the sync default (false) applies and the view renders observe* over the database. Move this lookup into a semantic remote action.",
    },
  },

  create(context) {
    const relative = filenameOf(context);
    if (ALLOWED_ZONE.test(relative)) return {};
    if (/\.(test|spec)\.[cm]?[jt]sx?$/.test(relative)) return {};

    // local name -> imported name, for remote fetch* actions
    const fetchLocals = new Map();

    return {
      ImportDeclaration(node) {
        if (node.importKind === "type") return;
        if (!REMOTE_ACTIONS.test(node.source?.value ?? "")) return;
        for (const specifier of node.specifiers) {
          const imported = specifier.imported?.name ?? specifier.imported?.value;
          if (typeof imported === "string" && imported.startsWith("fetch") && specifier.local?.name) {
            fetchLocals.set(specifier.local.name, imported);
          }
        }
      },

      CallExpression(node) {
        if (node.callee?.type !== "Identifier") return;
        const imported = fetchLocals.get(node.callee.name);
        if (!imported) return;
        const last = node.arguments[node.arguments.length - 1];
        if (last?.type === "Literal" && last.value === true) {
          context.report({ node: last, messageId: "fetchOnly", data: { name: imported } });
        }
      },
    };
  },
};
