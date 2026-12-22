import { REPO_ROOT } from "./_root.mjs";
// Remote action tests follow mattermost-mobile's pattern
// (app/actions/remote/*.test.ts, e.g. channel.test.ts):
//
//     const mockClient = {<restMethod>: jest.fn(), ...};   // module scope, shared
//
//     beforeAll(() => {
//         // @ts-ignore
//         NetworkManager.getClient = () => mockClient;
//     });
//
//     beforeEach(async () => {
//         await DatabaseManager.init([serverUrl]);
//         operator = DatabaseManager.serverDatabases[serverUrl]!.operator;
//     });
//
//     describe('<fn>', () => {
//         it('should … successfully', async () => {
//             mockClient.<restMethod>.mockResolvedValue(…);
//             const result = await <fn>(serverUrl, …);
//             expect(result).toEqual({…});
//         });
//         ...
//     });
//
// One flat top-level describe per exported action function and an error-path
// test per function. The network manager is the REAL module with getClient
// reassigned once in beforeAll — not automocked, and mock clients are never
// rebuilt per test; tests configure the shared mockClient's methods.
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

function calleeRootName(node) {
  let callee = node.callee;
  while (callee?.type === "MemberExpression") callee = callee.object;
  return callee?.type === "Identifier" ? callee.name : null;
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

const siblingCache = new Map();

/** Exported functions of the sibling action module, plus whether it talks to NetworkManager. */
function siblingExports(testFilename) {
  const logical = path.basename(testFilename).replace(/\.(test|spec)\.[cm]?[jt]sx?$/, "");
  const dir = path.dirname(testFilename);
  const sourcePath = ["ts", "tsx", "js", "jsx"]
    .map((ext) => path.join(dir, `${logical}.${ext}`))
    .find((candidate) => fs.existsSync(candidate));
  if (!sourcePath) return null;
  if (!siblingCache.has(sourcePath)) {
    const code = fs.readFileSync(sourcePath, "utf8");
    const { ast } = tseslint.parser.parseForESLint(code, { loc: true, range: true, filePath: sourcePath });
    const locals = new Set();
    for (const stmt of ast.body) {
      if (stmt.type === "FunctionDeclaration" && stmt.id) locals.add(stmt.id.name);
      if (stmt.type === "VariableDeclaration") {
        for (const decl of stmt.declarations) {
          if (decl.id.type === "Identifier" && isFunctionValue(unwrap(decl.init))) locals.add(decl.id.name);
        }
      }
    }
    const names = [];
    const fnBodies = new Map();
    const add = (name) => {
      if (name && !names.includes(name)) names.push(name);
    };
    for (const stmt of ast.body) {
      if (stmt.type === "ExportNamedDeclaration") {
        const decl = stmt.declaration;
        if (decl?.type === "FunctionDeclaration") add(decl.id?.name);
        if (decl?.type === "VariableDeclaration") {
          for (const declarator of decl.declarations) {
            if (declarator.id.type === "Identifier" && isFunctionValue(unwrap(declarator.init))) {
              add(declarator.id.name);
            }
          }
        }
        for (const specifier of stmt.specifiers ?? []) {
          if (specifier.local?.name && locals.has(specifier.local.name)) {
            add(specifier.exported?.name ?? specifier.local.name);
          }
        }
      }
      if (stmt.type === "ExportDefaultDeclaration") {
        if (stmt.declaration?.type === "FunctionDeclaration") add(stmt.declaration.id?.name);
        if (stmt.declaration?.type === "Identifier" && locals.has(stmt.declaration.name)) {
          add(stmt.declaration.name);
        }
      }
    }
    // Per-function flags from declaration bodies: does it call
    // NetworkManager.getClient directly, and does it catch anything?
    for (const stmt of ast.body) {
      const decl = stmt.type === "ExportNamedDeclaration" ? stmt.declaration : null;
      const record = (name, body) => {
        if (!name || !body || fnBodies.has(name)) return;
        let usesGetClient = false;
        let hasCatch = false;
        walk(body, (child) => {
          if (child.type === "CatchClause") hasCatch = true;
          if (
            child.type === "MemberExpression" &&
            child.property?.name === "getClient" &&
            child.object?.type === "Identifier" &&
            child.object.name === "NetworkManager"
          ) {
            usesGetClient = true;
          }
        });
        fnBodies.set(name, { usesGetClient, hasCatch });
      };
      if (decl?.type === "FunctionDeclaration") record(decl.id?.name, decl.body);
      if (decl?.type === "VariableDeclaration") {
        for (const declarator of decl.declarations) {
          if (declarator.id.type === "Identifier") record(declarator.id.name, unwrap(declarator.init)?.body);
        }
      }
    }
    siblingCache.set(sourcePath, {
      names,
      fnBodies,
      usesNetworkManager: code.includes("network_manager"),
      usesLog: code.includes("@plaatfm/core/utils/log") || code.includes("@utils/log"),
      usesErrors: code.includes("@plaatfm/core/utils/errors") || code.includes("@utils/errors"),
    });
  }
  return siblingCache.get(sourcePath);
}

function callbackOf(call) {
  return [...call.arguments].reverse().find((arg) => arg?.type === "ArrowFunctionExpression" || arg?.type === "FunctionExpression") ?? null;
}

const isDescribeCall = (node) =>
  node?.type === "CallExpression" && node.callee?.type === "Identifier" && node.callee.name === "describe";

const isTestCall = (node) =>
  node?.type === "CallExpression" && node.callee?.type === "Identifier" && (node.callee.name === "test" || node.callee.name === "it");

/** What one test body contains of the canonical pattern. */
function analyzeTest(callback) {
  const found = { mockClientWiring: false, perTestLiteral: false, rejection: false };
  walk(callback, (node) => {
    if (node.type === "VariableDeclarator" && node.id?.name === "mockClient") {
      found.perTestLiteral = true;
    }
    if (node.type !== "CallExpression" || node.callee?.type !== "MemberExpression") return;
    const member = node.callee.property?.name;
    if (member === "mockRejectedValue" || member === "mockRejectedValueOnce") found.rejection = true;
    if (typeof member === "string" && member.startsWith("mock") && calleeRootName(node) === "mockClient") {
      found.mockClientWiring = true;
    }
  });
  return found;
}

export default {
  meta: {
    type: "suggestion",
    docs: {
      description:
        "remote action tests (Mattermost pattern): shared module-scope mockClient wired via NetworkManager.getClient assignment in beforeAll, flat describe('<fn>') per exported function, beforeEach clearAllMocks + DatabaseManager.init",
    },
    schema: [],
    messages: {
      missingFunctionDescribe:
        "{{fn}} is exported by {{logical}} but has no flat top-level describe('{{fn}}'). One describe per action function, at top level.",
      missingMockClientSetup:
        "describe('{{fn}}') has no test configuring the shared mockClient (mockClient.<method>.mockResolvedValue/mockRejectedValue…).",
      missingErrorTest:
        "describe('{{fn}}') has no error-path test (mockRejectedValue(…) → result {error}). Every action gets a success and a rejection test.",
      forbiddenNetworkAutomock:
        "Do not jest.mock('@plaatfm/core/managers/network_manager'): Mattermost's pattern wires the shared mockClient by assignment in beforeAll (NetworkManager.getClient = () => mockClient) against the real manager.",
      missingMockClient:
        "Expected a module-scope `const mockClient = {…}` shared across tests, its methods as jest.fn().",
      missingGetClientAssignment:
        "Expected a top-level beforeAll containing `NetworkManager.getClient = () => mockClient`.",
      forbiddenPerTestMockClient:
        "Do not declare a per-test `const mockClient = {…}`: configure the shared module-scope mockClient instead (mockClient.<method>.mockResolvedValue(…)).",
      missingLogMock:
        "Expected jest.mock('@plaatfm/core/utils/log') at file scope — logDebug is automocked so error-path assertions can pin it.",
      missingErrorsMock:
        "Expected jest.mock('@plaatfm/core/utils/errors') at file scope — getFullErrorMessage is automocked so error-path assertions can pin it.",
      missingClearMocks:
        "Expected a top-level beforeEach containing jest.clearAllMocks().",
      missingDbInit:
        "Expected a top-level beforeEach containing await DatabaseManager.init([serverUrl]) (real operator, not a mocked DatabaseManager).",
    },
  },

  create(context) {
    const filename = String(context.filename ?? context.getFilename());
    const relative = filenameOf(context);
    if (!relative.includes("packages/core/commands/remote/") || !/\.(test|spec)\.[cm]?[jt]sx?$/.test(relative)) return {};

    const sibling = siblingExports(filename);
    if (!sibling?.names.length) return {};
    const logical = `${path.basename(filename).replace(/\.(test|spec)\.[cm]?[jt]sx?$/, "")}.ts`;

    const stack = [];
    const describes = new Map();
    let hasModuleMockClient = false;
    let hasAssignment = false;
    let hasLogMock = false;
    let hasErrorsMock = false;
    let hasClearMocks = false;
    let hasDbInit = false;

    const analyzeBeforeEach = (callback) => {
      walk(callback, (node) => {
        if (node.type !== "CallExpression") return;
        if (node.callee?.type === "MemberExpression" && node.callee.object?.name === "jest" && node.callee.property?.name === "clearAllMocks") {
          hasClearMocks = true;
        }
        if (calleeRootName(node) === "DatabaseManager" && node.callee?.property?.name === "init") {
          hasDbInit = true;
        }
      });
    };

    return {
      VariableDeclarator(node) {
        if (node.id?.name !== "mockClient" || node.init?.type !== "ObjectExpression") return;
        const ancestors = context.sourceCode.getAncestors(node);
        if (ancestors.some((a) => a.type === "ArrowFunctionExpression" || a.type === "FunctionExpression")) return;
        hasModuleMockClient = true;
      },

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
            const analyzed = analyzeTest(callback);
            if (analyzed.perTestLiteral) {
              context.report({ node, messageId: "forbiddenPerTestMockClient" });
            }
            stack[0].tests.push({ node, name: stringValue(node.arguments[0]), ...analyzed });
          }
          return;
        }
        if (node.callee?.type === "MemberExpression" && node.callee.object?.name === "jest") {
          if (node.callee.property?.name === "mock") {
            const mocked = stringValue(node.arguments[0]);
            if (mocked === "@plaatfm/core/managers/network_manager") {
              context.report({ node, messageId: "forbiddenNetworkAutomock" });
            }
            if (mocked === "@plaatfm/core/utils/log") hasLogMock = true;
            if (mocked === "@plaatfm/core/utils/errors") hasErrorsMock = true;
          }
          if (node.callee.property?.name === "clearAllMocks") hasClearMocks = true;
        }
        if (node.callee?.type === "Identifier" && node.callee.name === "beforeEach" && stack.length === 0) {
          const callback = callbackOf(node);
          if (callback) analyzeBeforeEach(callback);
        }
        if (node.callee?.type === "Identifier" && node.callee.name === "beforeAll" && stack.length === 0) {
          const callback = callbackOf(node);
          if (callback) {
            walk(callback, (child) => {
              if (child.type !== "AssignmentExpression") return;
              const left = child.left;
              if (
                left?.type === "MemberExpression" &&
                left.object?.type === "Identifier" &&
                left.object.name === "NetworkManager" &&
                left.property?.name === "getClient" &&
                child.right?.type === "ArrowFunctionExpression" &&
                child.right.body?.type === "Identifier" &&
                child.right.body.name === "mockClient"
              ) {
                hasAssignment = true;
              }
            });
          }
        }
      },

      "CallExpression:exit"(node) {
        if (isDescribeCall(node)) stack.pop();
      },

      "Program:exit"(node) {
        if (sibling.usesNetworkManager) {
          if (!hasModuleMockClient) {
            context.report({ node, messageId: "missingMockClient" });
          }
          if (!hasAssignment) {
            context.report({ node, messageId: "missingGetClientAssignment" });
          }
        }
        if (sibling.usesLog && !hasLogMock) {
          context.report({ node, messageId: "missingLogMock" });
        }
        if (sibling.usesErrors && !hasErrorsMock) {
          context.report({ node, messageId: "missingErrorsMock" });
        }
        if (!hasClearMocks) {
          context.report({ node, messageId: "missingClearMocks" });
        }
        if (!hasDbInit) {
          context.report({ node, messageId: "missingDbInit" });
        }
        for (const fn of sibling.names) {
          const record = describes.get(fn);
          if (!record) {
            context.report({ node, messageId: "missingFunctionDescribe", data: { fn, logical } });
            continue;
          }
          const flags = sibling.fnBodies.get(fn) ?? { usesGetClient: sibling.usesNetworkManager, hasCatch: true };
          if (flags.usesGetClient) {
            const wired = record.tests.some((t) => t.mockClientWiring);
            if (!wired) {
              context.report({ node: record.node, messageId: "missingMockClientSetup", data: { fn } });
            }
          }
          if (flags.hasCatch && !record.tests.some((t) => t.rejection)) {
            context.report({ node: record.node, messageId: "missingErrorTest", data: { fn } });
          }
        }
      },
    };
  },
};
