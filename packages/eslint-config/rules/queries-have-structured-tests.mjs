import { REPO_ROOT } from "./_root.mjs";
// Every queries module has a test shaped like mattermost-mobile's:
//
//     describe('<Query> Queries', () => {
//         describe('<method>', () => { it(...) });
//         ...
//     });
//
// One top-level describe named after the module (drive.ts -> "Drive
// Queries", server_records.ts -> "Server Records Queries"), then one nested
// describe per exported function, each holding its own its. This is a guide
// meant to fail across `packages/core/queries/` until the tests are restructured:
// grouped describes ("queries", "post query helpers", "getX / observeX"),
// per-method top-level describes, and empty stub describes all fail.
//
// Types-only modules export no functions and are skipped, as are integration
// tests (`*.integration.test.*`) and test files with no sibling source module
// (scenario suites like deletion_cascade.test.ts).
import fs from "node:fs";
import path from "node:path";

import tseslint from "typescript-eslint";

const PLATFORM_SUFFIX = /\.(web|native|ios|android)$/;

const filenameOf = (context) => {
  const raw = String(context.filename ?? context.getFilename()).replaceAll("\\", "/");
  const cwd = String(REPO_ROOT).replaceAll("\\", "/").replace(/\/+$/, "");
  return raw.startsWith(`${cwd}/`) ? raw.slice(cwd.length + 1) : raw;
};

const escapeRegExp = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** `drive` -> `Drive`, `server_records` -> `Server Records`, `useVideoStream` -> `Use Video Stream`. */
function queryNameFor(logical) {
  const words = logical
    .replace(/[_-]+/g, " ")
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/([A-Z]+)([A-Z][a-z])/g, "$1 $2")
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => word[0].toUpperCase() + word.slice(1));
  return `${words.join(" ")} Queries`;
}

/** Module name with test/integration/platform suffixes stripped: `useFileSource.web.test.ts` -> `useFileSource`. */
function logicalModuleName(filename) {
  return path.posix
    .basename(filename)
    .replace(/\.[cm]?[jt]sx?$/, "")
    .replace(/\.(test|spec)$/, "")
    .replace(/\.integration$/, "")
    .replace(PLATFORM_SUFFIX, "");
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

/** Names of the module's exported functions, in declaration order. */
function exportedFunctions(ast) {
  const localFunctions = new Set();
  for (const stmt of ast.body) {
    if (stmt.type === "FunctionDeclaration" && stmt.id) localFunctions.add(stmt.id.name);
    if (stmt.type === "VariableDeclaration") {
      for (const decl of stmt.declarations) {
        if (decl.id.type === "Identifier" && isFunctionValue(unwrap(decl.init))) {
          localFunctions.add(decl.id.name);
        }
      }
    }
  }

  const names = [];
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
        if (specifier.local?.name && localFunctions.has(specifier.local.name)) {
          add(specifier.exported?.name ?? specifier.local.name);
        }
      }
    }
    if (stmt.type === "ExportDefaultDeclaration") {
      if (stmt.declaration?.type === "FunctionDeclaration") add(stmt.declaration.id?.name);
      if (stmt.declaration?.type === "Identifier" && localFunctions.has(stmt.declaration.name)) {
        add(stmt.declaration.name);
      }
    }
  }
  return names;
}

const siblingSourceCache = new Map();

/** Exported functions of the source module a test file belongs to, or null when there is none. */
function siblingExports(testFilename, logical) {
  const dir = path.dirname(testFilename);
  const candidates = [];
  for (const ext of ["ts", "tsx", "js", "jsx"]) {
    candidates.push(`${logical}.${ext}`, `${logical}.web.${ext}`, `${logical}.native.${ext}`);
  }
  const sourcePath = candidates.map((name) => path.join(dir, name)).find((candidate) => fs.existsSync(candidate));
  if (!sourcePath) return null;
  if (!siblingSourceCache.has(sourcePath)) {
    const code = fs.readFileSync(sourcePath, "utf8");
    const { ast } = tseslint.parser.parseForESLint(code, { loc: true, range: true, filePath: sourcePath });
    siblingSourceCache.set(sourcePath, exportedFunctions(ast));
  }
  return siblingSourceCache.get(sourcePath);
}

function stringValue(node) {
  if (node?.type === "Literal" && typeof node.value === "string") return node.value;
  if (node?.type === "TemplateLiteral" && node.expressions.length === 0) {
    return node.quasis[0]?.value.cooked ?? null;
  }
  return null;
}

function describeName(node) {
  if (node.callee?.type !== "Identifier") return null;
  if (node.callee.name !== "describe" && node.callee.name !== "context") return null;
  return stringValue(node.arguments[0]);
}

function isTestCall(node) {
  let callee = node.callee;
  while (callee?.type === "MemberExpression") callee = callee.object;
  return callee?.type === "Identifier" && (callee.name === "it" || callee.name === "test");
}

export default {
  meta: {
    type: "suggestion",
    docs: { description: "queries modules have a test structured as '<Query> Queries' > describe('<method>') > it(...)" },
    schema: [],
    messages: {
      missingTest:
        "{{logical}}.ts exports {{methods}} but has no test. Add {{test}} with describe('{{expected}}', ...) holding one describe per exported function.",
      missingTopLevel:
        "Expected a top-level describe('{{expected}}', ...) in the test for {{logical}}, with one nested describe per exported function. Found: {{found}}.",
      unexpectedTopLevel:
        "describe('{{name}}') sits outside describe('{{expected}}'). Move its method describes under the top-level describe.",
      missingMethodDescribe:
        "describe('{{expected}}') has no describe('{{method}}'). {{method}} is exported by {{logical}} and needs its own nested describe.",
      emptyMethodDescribe:
        "describe('{{method}}') contains no it()/test(). A method describe is a guide stub only until it holds a test.",
    },
  },

  create(context) {
    const filename = String(context.filename ?? context.getFilename());
    const relative = filenameOf(context);
    if (!relative.includes("packages/core/queries/")) return {};

    const isTestFile = /\.(test|spec)\.[cm]?[jt]sx?$/.test(relative);
    if (relative.includes(".integration.test.") || relative.includes(".integration.spec.")) return {};
    const logical = logicalModuleName(relative);

    if (!isTestFile) {
      const dirEntries = new Map();
      return {
        Program(node) {
          const methods = exportedFunctions(node);
          if (!methods.length) return;
          const dir = path.dirname(filename);
          if (!dirEntries.has(dir)) {
            try {
              dirEntries.set(dir, fs.readdirSync(dir));
            } catch {
              dirEntries.set(dir, []);
            }
          }
          const testPattern = new RegExp(`^${escapeRegExp(logical)}(\\.[^.]+)?\\.(test|spec)\\.[^.]+$`);
          if (!dirEntries.get(dir).some((entry) => testPattern.test(entry))) {
            context.report({
              node,
              messageId: "missingTest",
              data: {
                logical,
                test: `${logical}.test.ts`,
                expected: queryNameFor(logical),
                methods: methods.join(", "),
              },
            });
          }
        },
      };
    }

    const methods = siblingExports(filename, logical);
    if (!methods?.length) return {};

    const expected = queryNameFor(logical);
    const stack = [];
    const tops = [];

    return {
      CallExpression(node) {
        const name = describeName(node);
        if (name !== null) {
          let record;
          if (stack.length === 1 && stack[0].children.has(name)) {
            record = stack[0].children.get(name);
          } else {
            record = { name, node, hasTest: false, children: new Map() };
            if (stack.length === 0) tops.push(record);
            if (stack.length === 1) stack[0].children.set(name, record);
          }
          stack.push(record);
          return;
        }
        if (isTestCall(node)) {
          for (const record of stack) record.hasTest = true;
        }
      },

      "CallExpression:exit"(node) {
        if (describeName(node) !== null) stack.pop();
      },

      "Program:exit"(node) {
        const top = tops.find((record) => record.name === expected);
        if (!top) {
          context.report({
            node,
            messageId: "missingTopLevel",
            data: {
              logical: `${logical}.ts`,
              expected,
              found: tops.length ? tops.map((record) => `'${record.name}'`).join(", ") : "no top-level describe",
            },
          });
          return;
        }
        for (const record of tops) {
          if (record === top) continue;
          context.report({ node: record.node, messageId: "unexpectedTopLevel", data: { name: record.name, expected } });
        }
        for (const method of methods) {
          const child = top.children.get(method);
          if (!child) {
            context.report({
              node: top.node,
              messageId: "missingMethodDescribe",
              data: { method, expected, logical: `${logical}.ts` },
            });
          } else if (!child.hasTest) {
            context.report({ node: child.node, messageId: "emptyMethodDescribe", data: { method } });
          }
        }
      },
    };
  },
};
