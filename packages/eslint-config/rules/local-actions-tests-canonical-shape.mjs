import { REPO_ROOT } from "./_root.mjs";
// Local action tests follow mattermost-mobile's pattern
// (docs/testing_guide.md "Local actions", e.g.
// app/products/playbooks/actions/local/channel.test.ts):
//
//     beforeEach(async () => {
//         await DatabaseManager.init([serverUrl]);
//         operator = DatabaseManager.serverDatabases[serverUrl]!.operator;
//     });
//
//     afterEach(async () => {
//         await DatabaseManager.destroyServerDatabase(serverUrl);
//     });
//
//     describe('<fn>', () => {              // flat, one per exported action
//         it('should handle not found database', ...);   // invalid serverUrl
//         it('should handle <entity> not found', ...);   // where applicable
//         it('should … successfully', ...);             // seeded via TestHelper.fake* + operator.handle*
//         it('should handle … errors', ...);            // DB write made to throw
//     });
//
// The database is REAL: mocking @/database/manager (or seeding hand-rolled
// mock databases/operators) is the deviation this rule exists to catch.
// A fn needs the trio when it touches DatabaseManager or has a catch; pure
// stubs (no DB, no catch) are exempt. This is a guide meant to fail for
// suites not yet restructured to the shape (mocked-manager base-case tests,
// and local modules with no test file at all).
import fs from "node:fs";
import path from "node:path";

import tseslint from "typescript-eslint";

const filenameOf = (context) => {
  const raw = String(context.filename ?? context.getFilename()).replaceAll("\\", "/");
  const cwd = String(REPO_ROOT).replaceAll("\\", "/").replace(/\/+$/, "");
  return raw.startsWith(`${cwd}/`) ? raw.slice(cwd.length + 1) : raw;
};

function stringValue(node) {
  if (node?.type === "Literal" && typeof node.value === "string") return node.value;
  if (node?.type === "TemplateLiteral" && node.expressions.length === 0) {
    return node.quasis[0]?.value.cooked ?? null;
  }
  return null;
}

/** Invoke `fn` for every AST node in the subtree rooted at `node`. */
function walk(node, fn) {
  if (!node || typeof node !== "object") return;
  if (Array.isArray(node)) {
    for (const child of node) walk(child, fn);
    return;
  }
  if (typeof node.type === "string") fn(node);
  for (const [key, value] of Object.entries(node)) {
    if (key === "parent") continue;
    if (value && typeof value === "object") walk(value, fn);
  }
}

function unwrap(node) {
  let current = node;
  while (
    current?.type === "TSAsExpression" ||
    current?.type === "TSSatisfiesExpression" ||
    current?.type === "TSNonNullExpression"
  ) {
    current = current.expression;
  }
  return current;
}

const isFunctionValue = (node) =>
  node?.type === "ArrowFunctionExpression" || node?.type === "FunctionExpression";

/** Exported functions of a local action module: name -> {usesDatabase, hasCatch}. */
function moduleFunctions(testFilename) {
  const logical = path.basename(testFilename).replace(/\.(test|spec)\.[cm]?[jt]sx?$/, "");
  const dir = path.dirname(testFilename);
  const sourcePath = ["ts", "tsx", "js", "jsx"]
    .map((ext) => path.join(dir, `${logical}.${ext}`))
    .find((candidate) => fs.existsSync(candidate));
  if (!sourcePath) return null;
  return functionsOf(fs.readFileSync(sourcePath, "utf8"), sourcePath);
}

function functionsOf(code, sourcePath) {
  const { ast } = tseslint.parser.parseForESLint(code, { loc: true, range: true, filePath: sourcePath });
  const locals = new Map();
  const note = (name, body) => {
    if (!name || !body || locals.has(name)) return;
    let usesDatabase = false;
    let hasCatch = false;
    walk(body, (child) => {
      if (child.type === "CatchClause") hasCatch = true;
      if (
        child.type === "MemberExpression" &&
        child.object?.type === "Identifier" &&
        child.object.name === "DatabaseManager"
      ) {
        usesDatabase = true;
      }
    });
    locals.set(name, { usesDatabase, hasCatch });
  };
  for (const stmt of ast.body) {
    const decl = stmt.type === "ExportNamedDeclaration" ? stmt.declaration : stmt.type === "ExportDefaultDeclaration" ? stmt.declaration : stmt;
    if (decl?.type === "FunctionDeclaration") note(decl.id?.name, decl.body);
    if (decl?.type === "VariableDeclaration") {
      for (const declarator of decl.declarations) {
        if (declarator.id.type === "Identifier") note(declarator.id.name, unwrap(declarator.init)?.body);
      }
    }
  }
  // Re-exports / export lists: keep a local fn under its exported name.
  const fns = new Map();
  for (const stmt of ast.body) {
    if (stmt.type !== "ExportNamedDeclaration") continue;
    if (stmt.declaration) continue;
    for (const specifier of stmt.specifiers ?? []) {
      const local = locals.get(specifier.local?.name);
      if (local) fns.set(specifier.exported?.name ?? specifier.local.name, local);
    }
  }
  for (const [name, info] of locals) {
    const exported =
      ast.body.some(
        (stmt) =>
          stmt.type === "ExportNamedDeclaration" &&
          ((stmt.declaration?.type === "FunctionDeclaration" && stmt.declaration.id?.name === name) ||
            (stmt.declaration?.type === "VariableDeclaration" &&
              stmt.declaration.declarations.some((d) => d.id?.name === name)) ||
            (stmt.specifiers ?? []).some((s) => (s.exported?.name ?? s.local?.name) === name)) ||
          (stmt.type === "ExportDefaultDeclaration" && stmt.declaration?.id?.name === name),
      );
    if (exported && !fns.has(name)) fns.set(name, info);
  }
  return fns;
}

function callbackOf(call) {
  return [...call.arguments].reverse().find((arg) => arg?.type === "ArrowFunctionExpression" || arg?.type === "FunctionExpression") ?? null;
}

const isDescribeCall = (node) =>
  node?.type === "CallExpression" && node.callee?.type === "Identifier" && node.callee.name === "describe";

const isTestCall = (node) =>
  node?.type === "CallExpression" && node.callee?.type === "Identifier" && (node.callee.name === "test" || node.callee.name === "it");

/** Error wiring inside one test body: a rejection mock, or any throw wiring. */
function testHasErrorWiring(callback) {
  let found = false;
  walk(callback, (node) => {
    if (found || node.type !== "CallExpression" || node.callee?.type !== "MemberExpression") return;
    const member = node.callee.property?.name;
    if (typeof member === "string" && member.startsWith("mockRejected")) found = true;
  });
  return found;
}

export default {
  meta: {
    type: "suggestion",
    docs: {
      description:
        "local action tests (Mattermost pattern): real DatabaseManager.init in beforeEach + destroy in afterEach, flat describe('<fn>') per action with not-found-database / success / error tests; never mock the database manager",
    },
    schema: [],
    messages: {
      missingTest:
        "{{logical}} exports {{methods}} but has no {{test}}. Local actions are tested against a real database (DatabaseManager.init in beforeEach, TestHelper.fake* seeding).",
      forbiddenDatabaseManagerMock:
        "Do not jest.mock('@plaatfm/core/database/manager') in a local action test: Mattermost's pattern uses the real manager with a real in-memory database (DatabaseManager.init in beforeEach), seeded via operator.handle* with TestHelper.fake* entities.",
      missingDbInit:
        "Expected a top-level beforeEach containing await DatabaseManager.init([serverUrl]) — the real database, not a mocked manager.",
      missingFunctionDescribe:
        "{{fn}} is exported by {{logical}} but has no flat top-level describe('{{fn}}'). One describe per local action function, at top level.",
      missingNotFoundDbTest:
        "describe('{{fn}}') has no 'not found database' test (call {{fn}} with an uninitialised serverUrl and expect {error}). Every local action covers the invalid-serverUrl path.",
      missingSuccessTest:
        "describe('{{fn}}') has no success test ('should … successfully' / base case) against seeded real-DB records.",
      missingErrorTest:
        "describe('{{fn}}') has no error-path test (make the DB write reject/throw and expect {error}). {{fn}} catches errors, so the failure path is part of its contract.",
    },
  },

  create(context) {
    const filename = String(context.filename ?? context.getFilename());
    const relative = filenameOf(context);
    if (!relative.startsWith("packages/core/commands/local/")) return {};

    const isTestFile = /\.(test|spec)\.[cm]?[jt]sx?$/.test(relative);
    const logical = path
      .basename(relative)
      .replace(/\.(test|spec)\.[cm]?[jt]sx?$/, "")
      .replace(/\.[cm]?[jt]sx?$/, "");
    const dir = path.dirname(filename);

    if (!isTestFile) {
      // Analyze the linted source itself, not a re-read of the file: the
      // sibling-existence check below is the only filesystem read, so the
      // rule works on virtual filenames and unsaved content alike.
      const fns = functionsOf(context.sourceCode.getText(), filename);
      const required = [...fns.entries()].filter(([, info]) => info.usesDatabase || info.hasCatch).map(([name]) => name);
      return {
        Program(node) {
          if (!required.length) return;
          let hasTest = false;
          try {
            hasTest = fs.readdirSync(dir).some((entry) => new RegExp(`^${logical}\\.(test|spec)\\.`).test(entry));
          } catch {
            hasTest = false;
          }
          if (!hasTest) {
            context.report({
              node,
              messageId: "missingTest",
              data: { logical: `${logical}.ts`, test: `${logical}.test.ts`, methods: required.join(", ") },
            });
          }
        },
      };
    }

    const fns = moduleFunctions(filename);
    if (!fns?.size) return {};
    const required = [...fns.entries()].filter(([, info]) => info.usesDatabase || info.hasCatch);
    if (!required.length) return {};

    const stack = [];
    const describes = new Map();
    let hasDbInit = false;

    return {
      CallExpression(node) {
        if (isDescribeCall(node)) {
          const name = stringValue(node.arguments[0]);
          const record = { name, node, tests: [] };
          if (stack.length === 0 && name !== null && !describes.has(name)) describes.set(name, record);
          stack.push(record);
          return;
        }
        if (isTestCall(node) && stack.length === 1) {
          const callback = callbackOf(node);
          if (callback) {
            stack[0].tests.push({ name: stringValue(node.arguments[0]) ?? "", errorWiring: testHasErrorWiring(callback) });
          }
          return;
        }
        if (node.callee?.type === "MemberExpression" && node.callee.object?.name === "jest" && node.callee.property?.name === "mock") {
          const mocked = stringValue(node.arguments[0]);
          if (mocked === "@plaatfm/core/database/manager" || mocked === "@database/manager") {
            context.report({ node, messageId: "forbiddenDatabaseManagerMock" });
          }
        }
        if (node.callee?.type === "Identifier" && node.callee.name === "beforeEach" && stack.length === 0) {
          const callback = callbackOf(node);
          if (callback) {
            walk(callback, (child) => {
              if (
                child.type === "CallExpression" &&
                child.callee?.type === "MemberExpression" &&
                child.callee.object?.name === "DatabaseManager" &&
                child.callee.property?.name === "init"
              ) {
                hasDbInit = true;
              }
            });
          }
        }
      },

      "CallExpression:exit"(node) {
        if (isDescribeCall(node)) stack.pop();
      },

      "Program:exit"(node) {
        if (!hasDbInit) {
          context.report({ node, messageId: "missingDbInit" });
        }
        for (const [fn, info] of required) {
          const record = describes.get(fn);
          if (!record) {
            context.report({ node, messageId: "missingFunctionDescribe", data: { fn, logical: `${logical}.ts` } });
            continue;
          }
          const names = record.tests.map((t) => t.name.toLowerCase());
          if (!names.some((n) => n.includes("not found database"))) {
            context.report({ node: record.node, messageId: "missingNotFoundDbTest", data: { fn } });
          }
          if (!names.some((n) => n.includes("successfully") || n.includes("base case"))) {
            context.report({ node: record.node, messageId: "missingSuccessTest", data: { fn } });
          }
          if (info.hasCatch && !record.tests.some((t) => t.errorWiring || t.name.toLowerCase().includes("error"))) {
            context.report({ node: record.node, messageId: "missingErrorTest", data: { fn } });
          }
        }
      },
    };
  },
};
