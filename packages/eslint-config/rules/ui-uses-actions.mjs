import { REPO_ROOT } from "./_root.mjs";
// UI uses actions and queries, never the database layer.
//
// The data architecture is layered: `client/` talks to the server,
// `database/` persists, `queries/` reads and `actions/` writes. Screens and
// components sit on top and may touch only the last two doorways:
//
//     UI -> actions (writes) / queries (reads) -> database
//
// Reaching around them (e.g. `DatabaseManager.setActiveServerDatabase` from a
// component) couples the view to persistence and skips whatever the action
// does around the write (events, the shell bridge, rollback). Put the call in
// `packages/core/commands/...` and call that instead. mattermost-mobile keeps the same
// split, e.g. its server list calls `switchToServer` from `@plaatfm/core/commands/app/server`
// rather than the manager.
//
// `@database/components` is the composition root (providers/HOC), not a data
// access, and type-only imports are erased at runtime, so both are allowed.

const UI_FILE = /^src\/(?:app|components|hooks)\/|^src\/extensions\/[^/]+\/(?:components|routes)\//;
const ALLOWED = new Set(["@database/components", "@plaatfm/core/database/components"]);

// ESLint hands rules an absolute filename; UI_FILE is written relative to the
// project root.
const filenameOf = (context) => {
  const raw = String(context.filename ?? context.getFilename()).replaceAll("\\", "/");
  const cwd = String(REPO_ROOT).replaceAll("\\", "/").replace(/\/+$/, "");
  return raw.startsWith(`${cwd}/`) ? raw.slice(cwd.length + 1) : raw;
};

const isDatabaseImport = (source) =>
  typeof source === "string" &&
  /^@\/?database(?:\/|$)/.test(source) &&
  !ALLOWED.has(source);

export default {
  meta: {
    type: "problem",
    docs: { description: "UI calls actions and queries, not the database layer directly" },
    schema: [],
    messages: {
      uiUsesActions:
        "UI uses actions and queries, not `{{source}}` directly. Move this into an action (`@plaatfm/core/commands/...`) or a query (`@queries/...`) and call that.",
    },
  },

  create(context) {
    const filename = filenameOf(context);
    if (!UI_FILE.test(filename)) return {};
    if (/\.(test|spec)\.[cm]?[jt]sx?$/.test(filename)) return {};

    const report = (node, source) =>
      context.report({ node, messageId: "uiUsesActions", data: { source } });

    return {
      ImportDeclaration(node) {
        if (node.importKind === "type") return;
        const source = node.source.value;
        if (typeof source === "string" && isDatabaseImport(source)) {
          report(node, source);
        }
      },

      ImportExpression(node) {
        const source = node.source;
        if (source.type === "Literal" && isDatabaseImport(source.value)) {
          report(node, source.value);
        }
      },

      CallExpression(node) {
        if (node.callee.type !== "Identifier" || node.callee.name !== "require") return;
        const [source] = node.arguments;
        if (source?.type === "Literal" && isDatabaseImport(source.value)) {
          report(node, source.value);
        }
      },
    };
  },
};
