// Loads the extension graph for real, in node, by transpiling src/ on the fly
// and stubbing everything that isn't part of the graph (react-native, expo,
// components, icons). Static analysis can't follow `FILE_ACTION_REGISTRATIONS
// .map(actionExtension)` or `CATALOGUE.find(...)`, and those build ~40 of the
// registrations; running the real modules resolves them exactly, and calls the
// `label: () => string` thunks for free.

import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { createRequire } from "node:module";
import ts from "typescript";

const ROOT = path.resolve(import.meta.dirname, "../..");
const SRC = path.join(ROOT, "src");
const nodeRequire = createRequire(path.join(ROOT, "package.json"));

/** Bare specifiers we want the real implementation of. Everything else is stubbed. */
const REAL = new Set(["valtio", "valtio/vanilla", "rxjs", "rxjs/operators"]);

const EXTS = [".ts", ".tsx", ".mjs", ".js", ".jsx"];

/** Callable, infinitely deep placeholder. Survives destructuring, calls, `new`, JSX and template literals. */
function makeStub(name) {
  const props = new Map();
  const target = function () {};
  target.displayName = name;
  return new Proxy(target, {
    get(_t, key) {
      if (key === Symbol.toPrimitive || key === "toString") return () => `[${name}]`;
      if (key === Symbol.iterator) return undefined;
      if (key === "__esModule") return true;
      if (typeof key === "symbol") return undefined;
      if (!props.has(key)) props.set(key, makeStub(`${name}.${String(key)}`));
      return props.get(key);
    },
    apply: () => makeStub(`${name}()`),
    construct: () => makeStub(`new ${name}`),
  });
}

function resolve(spec, fromDir) {
  let base;
  if (spec.startsWith("@/")) base = path.join(SRC, spec.slice(2));
  else if (spec.startsWith("@modules/")) base = path.join(ROOT, "modules", spec.slice(9));
  else if (spec.startsWith("@plaatfm/")) base = path.join(ROOT, "packages", spec.slice(9));
  else if (spec.startsWith(".")) base = path.resolve(fromDir, spec);
  else return null;

  if (fs.existsSync(base) && fs.statSync(base).isFile()) return base;
  for (const e of EXTS) if (fs.existsSync(base + e)) return base + e;
  for (const e of EXTS) if (fs.existsSync(path.join(base, "index" + e))) return path.join(base, "index" + e);
  return null;
}

const cache = new Map();
/** Modules that threw on import and got stubbed instead. */
export const failures = [];

function loadFile(file) {
  if (cache.has(file)) return cache.get(file).exports;

  const module = { exports: {} };
  cache.set(file, module);

  const { outputText: transpiled } = ts.transpileModule(fs.readFileSync(file, "utf8"), {
    fileName: file,
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      jsx: ts.JsxEmit.ReactJSX,
      esModuleInterop: true,
      verbatimModuleSyntax: false,
    },
  });

  // import.meta does not exist in the CJS-wrapped vm context; give module
  // top-level asset-path code (e.g. ExcalidrawCanvas's ASSET_PATH) a URL.
  const outputText = transpiled.replaceAll("import.meta.url", JSON.stringify(`file://${file}`));

  const dir = path.dirname(file);
  const require = (spec) => {
    const resolved = resolve(spec, dir);
    if (resolved) return loadFile(resolved);
    if (REAL.has(spec)) return nodeRequire(spec);
    return makeStub(spec);
  };

  const fn = vm.runInThisContext(
    `(function (exports, require, module, __filename, __dirname, __DEV__) {${outputText}\n})`,
    { filename: file },
  );
  try {
    // __DEV__ is a React Native global the graph's modules read at import time;
    // without it the load throws and the module is silently stubbed (spec 10).
    fn(module.exports, require, module, file, dir, true);
  } catch (err) {
    failures.push({ file: path.relative(ROOT, file), error: String(err?.message ?? err) });
    module.exports = makeStub(path.relative(ROOT, file));
  }
  return module.exports;
}

export function load(spec) {
  const file = resolve(spec, SRC);
  if (!file) throw new Error(`cannot resolve ${spec}`);
  return loadFile(file);
}

export { ROOT, SRC };
