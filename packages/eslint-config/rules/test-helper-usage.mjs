import { REPO_ROOT } from "./_root.mjs";
// Tests use the shared @test helpers instead of re-deriving them per file
// (Mattermost's test/ helpers, adapted):
//
//  - Fake timers go through @test/timer_helpers: `enableFakeTimers()` (which
//    does not fake nextTick, so promise chains still settle),
//    `disableFakeTimers()`, `advanceTimers(ms)` (advance + flush a tick),
//    and `flushAllTimers()` (advance until nothing is pending). Calling
//    jest.useFakeTimers/useRealTimers/advanceTimersByTime/runAllTimers/
//    runOnlyPendingTimers directly reintroduces the hanging-promise
//    failures the helpers exist to avoid.
//  - Mock-call extraction goes through @test/mock_helpers
//    (`getFirstCall` / `getLastCall` / `getLastCallForButton`) instead of
//    manual `.mock.calls[i]` indexing, so the "which call" intent is named
//    at the assertion site. Collective assertions on `.mock.calls` as a
//    whole (length, flat()) are not extraction and stay legal.
//  - `jest.mock` factories must not call bare `require()` (Mattermost's
//    testing guide: factories are hoisted — no require or out-of-scope
//    variables; configure the mock after import via jest.mocked instead).
//    `jest.requireActual` stays legal.
//  - Entity fixtures named `fake*` come from TestHelper.fake* calls, not
//    hand-written object literals (the `mockClient` object in remote
//    action tests is a client mock, not an entity fixture, and is exempt).
//  - `createTestConnection` is only for transformer tests, mirroring
//    Mattermost (its only callers are the operator transformer suites).
//    Everything else seeds a real DatabaseManager database.

const TRANSFORMER_TEST = /^packages\/core\/database\/operator\/server_data_operator\/transformers\/.*\.test\.[cm]?[jt]sx?$/;
const TIMER_METHODS = new Set([
  "useFakeTimers",
  "useRealTimers",
  "advanceTimersByTime",
  "advanceTimersByTimeAsync",
  "runAllTimers",
  "runAllTimersAsync",
  "runOnlyPendingTimers",
]);

const filenameOf = (context) => {
  const raw = String(context.filename ?? context.getFilename()).replaceAll("\\", "/");
  const cwd = String(REPO_ROOT).replaceAll("\\", "/").replace(/\/+$/, "");
  return raw.startsWith(`${cwd}/`) ? raw.slice(cwd.length + 1) : raw;
};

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

export default {
  meta: {
    type: "suggestion",
    docs: {
      description:
        "test helpers: fake timers via @test/timer_helpers; mock-call extraction via @test/mock_helpers getFirstCall/getLastCall; no require() in jest.mock factories; fake* fixtures via TestHelper.fake*; createTestConnection only in transformer tests",
    },
    schema: [],
    messages: {
      directTimerCall:
        "Use @test/timer_helpers instead of jest.{{method}} directly — enableFakeTimers() does not fake nextTick, advanceTimers(ms) also flushes the promise queue, and flushAllTimers() advances until nothing is pending.",
      createTestConnectionScope:
        "createTestConnection is only for transformer tests (Mattermost's usage). Other DB tests use DatabaseManager.init and seed via operator.handle* with TestHelper.fake* entities.",
      manualMockCallsIndex:
        "Extract mock calls via @test/mock_helpers (getFirstCall/getLastCall/getLastCallForButton) instead of manual .mock.calls[i] indexing — or assert with toHaveBeenCalledWith when no extraction is needed.",
      requireInMockFactory:
        "Do not call require() inside a jest.mock factory (factories are hoisted above imports). Return {__esModule: true, default: jest.fn()} from the factory and configure the mock after import with jest.mocked(), or use jest.requireActual for the real module.",
      handrolledFakeEntity:
        "{{name}} is a hand-written object literal. Entity fixtures go through TestHelper.fake* (e.g. TestHelper.fakeUser({id: 'u1'})) so defaults stay in one place.",
    },
  },

  create(context) {
    const relative = filenameOf(context);
    if (!/\.(test|spec)\.[cm]?[jt]sx?$/.test(relative)) return {};

    return {
      ImportDeclaration(node) {
        const source = node.source.value;
        if (
          typeof source === "string" &&
          source.includes("create_test_connection") &&
          !TRANSFORMER_TEST.test(relative)
        ) {
          context.report({ node, messageId: "createTestConnectionScope" });
        }
      },

      VariableDeclarator(node) {
        const name = node.id?.name;
        if (typeof name !== "string" || !/^fake[A-Z]/.test(name)) return;
        if (unwrap(node.init)?.type === "ObjectExpression") {
          context.report({ node, messageId: "handrolledFakeEntity", data: { name } });
        }
      },

      MemberExpression(node) {
        // `<x>.mock.calls[i]` manual extraction.
        if (!node.computed) return;
        const calls = node.object;
        if (
          calls?.type === "MemberExpression" &&
          calls.property?.name === "calls" &&
          calls.object?.type === "MemberExpression" &&
          calls.object.property?.name === "mock"
        ) {
          context.report({ node, messageId: "manualMockCallsIndex" });
        }
      },

      CallExpression(node) {
        const callee = node.callee;
        if (callee?.type !== "MemberExpression") return;
        const objectName = callee.object?.name;
        const method = callee.property?.name;

        if (objectName === "jest" && TIMER_METHODS.has(method)) {
          context.report({ node, messageId: "directTimerCall", data: { method } });
        }

        if (objectName === "jest" && (method === "mock" || method === "doMock")) {
          const factory = node.arguments[1];
          if (factory?.type === "ArrowFunctionExpression" || factory?.type === "FunctionExpression") {
            walk(factory, (child) => {
              if (child.type === "CallExpression" && child.callee?.type === "Identifier" && child.callee.name === "require") {
                context.report({ node: child, messageId: "requireInMockFactory" });
              }
            });
          }
        }
      },
    };
  },
};
