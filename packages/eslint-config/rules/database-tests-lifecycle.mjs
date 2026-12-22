import { REPO_ROOT } from "./_root.mjs";
// Database tests pair every DatabaseManager.init with a destroy in the
// matching cleanup scope (mattermost-mobile docs/testing_guide.md and
// CLAUDE.md "Database Testing": init in beforeEach, destroyServerDatabase
// in afterEach, so a real in-memory LokiJS database never leaks between
// suites):
//
//   beforeEach(async () => { await DatabaseManager.init([serverUrl]); });
//   afterEach(async () => { await DatabaseManager.destroyServerDatabase(serverUrl); });
//
// The pairing is by scope, not by file: an init inside beforeAll needs its
// destroy in afterAll, and an init inside a single test (some query suites
// give each scenario its own server url) needs the destroy inside that
// same test. `DatabaseManager.init([])` (app database only) has no server
// counterpart to destroy and is skipped, as are the manager's own tests
// (packages/core/database/manager/), where init/destroy are the API under test.

const filenameOf = (context) => {
  const raw = String(context.filename ?? context.getFilename()).replaceAll("\\", "/");
  const cwd = String(REPO_ROOT).replaceAll("\\", "/").replace(/\/+$/, "");
  return raw.startsWith(`${cwd}/`) ? raw.slice(cwd.length + 1) : raw;
};

const HOOKS = new Set(["beforeEach", "beforeAll", "afterEach", "afterAll"]);
const TESTS = new Set(["it", "test"]);

/** Nearest enclosing hook/test callback name for a node, plus that call node. */
function enclosingScope(context, node) {
  const ancestors = context.sourceCode.getAncestors(node);
  for (let i = ancestors.length - 1; i >= 0; i--) {
    const ancestor = ancestors[i];
    if (ancestor.type !== "CallExpression" || ancestor.callee?.type !== "Identifier") continue;
    const name = ancestor.callee.name;
    if (HOOKS.has(name)) return { kind: name, call: ancestor };
    if (TESTS.has(name)) return { kind: "test", call: ancestor };
  }
  return { kind: "module", call: null };
}

function memberCall(node, objectName, propertyName) {
  return (
    node.type === "CallExpression" &&
    node.callee?.type === "MemberExpression" &&
    node.callee.object?.name === objectName &&
    node.callee.property?.name === propertyName
  );
}

export default {
  meta: {
    type: "suggestion",
    docs: {
      description:
        "database tests pair DatabaseManager.init with destroyServerDatabase in the matching cleanup scope (beforeEach/afterEach, beforeAll/afterAll, or same test)",
    },
    schema: [],
    messages: {
      missingAfterEach:
        "DatabaseManager.init in beforeEach needs DatabaseManager.destroyServerDatabase in afterEach (Mattermost's DB-test lifecycle: real in-memory DB per test, always cleaned up).",
      missingAfterAll:
        "DatabaseManager.init in beforeAll needs DatabaseManager.destroyServerDatabase in afterAll.",
      missingInTest:
        "DatabaseManager.init inside a test needs DatabaseManager.destroyServerDatabase in the same test, so the database does not leak into later suites.",
      initOutsideHook:
        "DatabaseManager.init belongs in beforeEach (destroyServerDatabase in afterEach), per Mattermost's DB-test lifecycle — not at module scope or in a describe body.",
    },
  },

  create(context) {
    const relative = filenameOf(context);
    if (!relative.startsWith("src/") || !/\.(test|spec)\.[cm]?[jt]sx?$/.test(relative)) return {};
    // The manager's own suites exercise init/destroy as the API under test.
    if (relative.startsWith("packages/core/database/manager/")) return {};

    const inits = [];
    const destroys = [];

    return {
      CallExpression(node) {
        if (memberCall(node, "DatabaseManager", "init")) {
          // init([]) creates only the app database, which has no
          // destroyServerDatabase counterpart.
          const [arg] = node.arguments;
          if (arg?.type === "ArrayExpression" && arg.elements.length === 0) return;
          inits.push({ node, ...enclosingScope(context, node) });
        }
        if (memberCall(node, "DatabaseManager", "destroyServerDatabase")) {
          destroys.push({ node, ...enclosingScope(context, node) });
        }
      },

      "Program:exit"() {
        for (const init of inits) {
          if (init.kind === "beforeEach") {
            if (!destroys.some((d) => d.kind === "afterEach")) {
              context.report({ node: init.node, messageId: "missingAfterEach" });
            }
          } else if (init.kind === "beforeAll") {
            if (!destroys.some((d) => d.kind === "afterAll")) {
              context.report({ node: init.node, messageId: "missingAfterAll" });
            }
          } else if (init.kind === "test") {
            if (!destroys.some((d) => d.kind === "test" && d.call === init.call)) {
              context.report({ node: init.node, messageId: "missingInTest" });
            }
          } else {
            context.report({ node: init.node, messageId: "initOutsideHook" });
          }
        }
      },
    };
  },
};
