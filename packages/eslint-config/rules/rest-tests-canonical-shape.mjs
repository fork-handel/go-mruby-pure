import { REPO_ROOT } from "./_root.mjs";
// Rest tests follow mattermost's canonical shape, one test per Mix method:
//
//     describe('ClientX', () => {
//         test('<method>', async () => {
//             const expectedUrl = …;
//             const expectedOptions = {method: '…', …};
//             await client.<method>(…);
//             expect(client.doFetch).toHaveBeenCalledWith(expectedUrl, expectedOptions);
//         });
//     });
//
// The client under test comes from TestHelper.createClient() in beforeAll
// (Mattermost's app/client/rest pattern) with `client.doFetch = jest.fn()`;
// constructing `new Client(...)` directly in a canonical test is forbidden.
//
// Every method of the sibling `ClientXMix` interface gets a same-named test
// (pattern: full coverage, in interface order), and each such test arranges
// `expectedUrl`/`expectedOptions`, acts once, and asserts the exact pair at
// the doFetch seam. Extra variant tests (`should reject <method> when …`)
// may exist alongside, but they don't substitute for the canonical test.
//
// This is a guide meant to fail across `packages/core/client/rest/*.test.ts` until the
// tests are rewritten to the shape: per-verb fakes asserted with
// stringContaining/expect.any(Object) fail `seamAssertion`, and methods with
// no same-named test fail coverage.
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

const mixCache = new Map();

/** `{ name, methods }` of the `ClientXMix` interface in the sibling source, or null. */
function siblingMix(testFilename) {
  const logical = path.basename(testFilename).replace(/\.(test|spec)\.[cm]?[jt]sx?$/, "");
  const dir = path.dirname(testFilename);
  const sourcePath = ["ts", "tsx", "js", "jsx"]
    .map((ext) => path.join(dir, `${logical}.${ext}`))
    .find((candidate) => fs.existsSync(candidate));
  if (!sourcePath) return null;
  if (!mixCache.has(sourcePath)) {
    const { ast } = tseslint.parser.parseForESLint(fs.readFileSync(sourcePath, "utf8"), {
      loc: true,
      range: true,
      filePath: sourcePath,
    });
    let mix = null;
    for (const rawStmt of ast.body) {
      const stmt = rawStmt.type === "ExportNamedDeclaration" ? rawStmt.declaration : rawStmt;
      if (stmt?.type !== "TSInterfaceDeclaration" || !stmt.id.name.endsWith("Mix")) continue;
      const methods = [];
      for (const member of stmt.body.body) {
        const name = member.key?.name ?? member.key?.value;
        if (typeof name === "string" && !methods.includes(name)) methods.push(name);
      }
      mix = { name: stmt.id.name, methods };
      break;
    }
    mixCache.set(sourcePath, mix);
  }
  return mixCache.get(sourcePath);
}

function callbackOf(call) {
  return [...call.arguments].reverse().find((arg) => arg?.type === "ArrowFunctionExpression" || arg?.type === "FunctionExpression") ?? null;
}

/** Top-level `const expectedUrl` / `const expectedOptions = {method: …}` in the test callback. */
function arrangedNames(callback) {
  const found = { expectedUrl: false, expectedOptions: false };
  const body = callback?.body?.type === "BlockStatement" ? callback.body.body : [];
  for (const stmt of body) {
    if (stmt.type !== "VariableDeclaration") continue;
    for (const decl of stmt.declarations) {
      if (decl.id.type !== "Identifier") continue;
      if (decl.id.name === "expectedUrl") found.expectedUrl = true;
      if (decl.id.name === "expectedOptions" && decl.init?.type === "ObjectExpression") {
        const hasMethod = decl.init.properties.some(
          (prop) => (prop.key?.name ?? prop.key?.value) === "method",
        );
        if (hasMethod) found.expectedOptions = true;
      }
    }
  }
  return found;
}

/**
 * The seam assertion, either transport:
 * `expect(client.doFetch).toHaveBeenCalledWith(expectedUrl, expectedOptions)` (REST), or
 * `expect(client.fetchDavWithRefresh).toHaveBeenCalledWith(expectedUrl, …)` (DAV mixes go
 * through fetchDavWithRefresh, whose init is a factory — the assertion pins the URL).
 */
function hasSeamAssertion(callback) {
  let found = false;
  walk(callback, (node) => {
    if (found || node.type !== "CallExpression") return;
    const callee = node.callee;
    if (callee?.type !== "MemberExpression") return;
    // No-request methods: expect(client.doFetch).not.toHaveBeenCalled()
    if (callee.property?.name === "toHaveBeenCalled" && callee.object?.property?.name === "not") {
      const notCall = callee.object.object;
      const [seam] = notCall?.type === "CallExpression" ? notCall.arguments : [];
      if (seam?.type === "MemberExpression" && seam.property?.name === "doFetch") found = true;
      return;
    }
    if (callee.property?.name !== "toHaveBeenCalledWith") return;
    const expectCall = callee.object;
    if (expectCall?.type !== "CallExpression" || calleeRootName(expectCall) !== "expect") return;
    const [seam] = expectCall.arguments;
    const [url, options] = node.arguments;
    if (url?.type !== "Identifier" || url.name !== "expectedUrl") return;
    // Raw-body reads (getBytes): expect(fetch).toHaveBeenCalledWith(expectedUrl, expectedOptions)
    if (seam?.type === "Identifier" && seam.name === "fetch" && options?.type === "Identifier" && options.name === "expectedOptions") {
      found = true;
      return;
    }
    if (seam?.type !== "MemberExpression") return;
    if (seam.property?.name === "doFetch" && options?.type === "Identifier" && options.name === "expectedOptions") {
      found = true;
    }
    if (seam.property?.name === "fetchDavWithRefresh") {
      found = true;
    }

  });
  return found;
}

export default {
  meta: {
    type: "suggestion",
    docs: {
      description:
        "rest tests: one canonical test per ClientXMix method — arrange expectedUrl/expectedOptions, act, assert expect(client.doFetch).toHaveBeenCalledWith(expectedUrl, expectedOptions)",
    },
    schema: [],
    messages: {
      unknownTestName:
        "test('{{name}}') is not a {{mix}} method and not a variant of one (e.g. 'should reject <method> when …'). Canonical tests are named after the Mix method they cover.",
      missingExpectedUrl:
        "test('{{name}}') must arrange `const expectedUrl = …` (from the client's route helpers) before acting.",
      missingExpectedOptions:
        "test('{{name}}') must arrange `const expectedOptions = {method: '…', …}` before acting.",
      missingSeamAssertion:
        "test('{{name}}') must assert the seam with the arranged pair — expect(client.doFetch).toHaveBeenCalledWith(expectedUrl, expectedOptions) (REST) or expect(client.fetchDavWithRefresh).toHaveBeenCalledWith(expectedUrl, …) (DAV) — exact equality, not fuzzy matchers on a fake transport.",
      missingMethodTest:
        "{{mix}}.{{method}} has no test('{{method}}'). Every Mix method gets a same-named canonical test.",
      missingCreateClient:
        "Expected a beforeAll containing `client = TestHelper.createClient()` (Mattermost's app/client/rest pattern).",
      forbiddenNewClient:
        "Do not construct `new Client(...)` in a canonical rest test: use TestHelper.createClient() in beforeAll.",
    },
  },

  create(context) {
    const filename = String(context.filename ?? context.getFilename());
    const relative = filenameOf(context);
    if (!relative.includes("packages/core/client/rest/") || !/\.(test|spec)\.[cm]?[jt]sx?$/.test(relative)) return {};

    const mix = siblingMix(filename);
    if (!mix?.methods.length) return {};

    const seen = new Set();
    let hasCreateClient = false;

    return {
      NewExpression(node) {
        if (node.callee?.type === "Identifier" && node.callee.name === "Client") {
          context.report({ node, messageId: "forbiddenNewClient" });
        }
      },

      CallExpression(node) {
        if (node.callee?.type === "Identifier" && node.callee.name === "beforeAll") {
          const callback = callbackOf(node);
          if (callback) {
            walk(callback, (child) => {
              if (
                child.type === "CallExpression" &&
                child.callee?.type === "MemberExpression" &&
                child.callee.object?.name === "TestHelper" &&
                child.callee.property?.name === "createClient"
              ) {
                hasCreateClient = true;
              }
            });
          }
        }
        const root = calleeRootName(node);
        if (root !== "test" && root !== "it") return;
        if (node.callee.type !== "Identifier") return;
        const name = stringValue(node.arguments[0]);
        if (name === null) return;
        const callback = callbackOf(node);
        if (!callback) return;

        const exact = mix.methods.includes(name);
        const variant = !exact && name.startsWith("should ") && mix.methods.some((method) => name.includes(method));
        if (!exact && !variant) {
          context.report({ node, messageId: "unknownTestName", data: { name, mix: mix.name } });
          return;
        }
        if (variant) return;

        seen.add(name);
        // Sync methods (photo source builders) make no request — there is no seam to assert.
        if (!callback.async) return;
        const arranged = arrangedNames(callback);
        if (!arranged.expectedUrl) {
          context.report({ node, messageId: "missingExpectedUrl", data: { name } });
        }
        if (!arranged.expectedOptions) {
          context.report({ node, messageId: "missingExpectedOptions", data: { name } });
        }
        if (!hasSeamAssertion(callback)) {
          context.report({ node, messageId: "missingSeamAssertion", data: { name } });
        }
      },

      "Program:exit"(node) {
        if (!hasCreateClient) {
          context.report({ node, messageId: "missingCreateClient" });
        }
        for (const method of mix.methods) {
          if (!seen.has(method)) {
            context.report({ node, messageId: "missingMethodTest", data: { method, mix: mix.name } });
          }
        }
      },
    };
  },
};
