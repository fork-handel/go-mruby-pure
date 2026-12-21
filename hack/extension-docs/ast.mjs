// The half the runtime can't see: export names, JSDoc prose, source lines, the
// shape of the `Extension` union, and which component reads which point.

import fs from "node:fs";
import path from "node:path";
import ts from "typescript";
import { ROOT, SRC } from "./load.mjs";

const parse = (file) =>
  ts.createSourceFile(file, fs.readFileSync(file, "utf8"), ts.ScriptTarget.Latest, true);

const rel = (file) => path.relative(ROOT, file);
const lineOf = (sf, node) => sf.getLineAndCharacterOfPosition(node.getStart(sf)).line + 1;

/**
 * The `/** ... *\/` block immediately before `pos`, as one line. Walks back
 * over whitespace and the `|` of a union member; a blank line means the
 * comment belongs to something else (a file header, a section divider).
 */
function docBefore(sf, pos) {
  const text = sf.text;
  let i = pos - 1;
  let newlines = 0;
  while (i >= 0 && /[\s|]/.test(text[i])) {
    if (text[i] === "\n") newlines++;
    i--;
  }
  if (newlines > 1 || text.slice(i - 1, i + 1) !== "*/") return "";
  const start = text.lastIndexOf("/**", i);
  if (start < 0) return "";
  return text
    .slice(start + 3, i - 1)
    .split("\n")
    .map((l) => l.replace(/^\s*\*?\s?/, "").trim())
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();
}

const doc = (sf, node) => docBefore(sf, node.pos === node.getStart(sf) ? node.pos : node.getStart(sf));

/** Union members start after the `|`, so their doc sits before `pos` itself. */
const docOfUnionMember = (sf, node) => docBefore(sf, node.pos);

export function sourceFiles() {
  const out = [];
  const walk = (dir) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, e.name);
      if (e.isDirectory()) walk(full);
      else if (/\.tsx?$/.test(e.name)) out.push(full);
    }
  };
  walk(SRC);
  // Internal extension apps are their own packages under packages/extension-<name>.
  const packagesDir = path.join(ROOT, "packages");
  for (const e of fs.readdirSync(packagesDir, { withFileTypes: true })) {
    if (e.isDirectory() && (e.name.startsWith("extension-") || e.name.startsWith("preview-extension-"))) walk(path.join(packagesDir, e.name));
  }
  return out;
}

/** name -> { doc, file, line } for every export of extension-system/extension-points.ts. */
export function pointDeclarations() {
  const file = path.join(ROOT, "packages/extension-system/extension-points.ts");
  const sf = parse(file);
  const out = new Map();
  for (const stmt of sf.statements) {
    if (!ts.isVariableStatement(stmt)) continue;
    if (!stmt.modifiers?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword)) continue;
    for (const d of stmt.declarationList.declarations) {
      if (!ts.isIdentifier(d.name)) continue;
      // A list of points is not itself a point.
      if (d.initializer && ts.isArrayLiteralExpression(d.initializer)) continue;
      out.set(d.name.text, { doc: doc(sf, stmt), file: rel(file), line: lineOf(sf, stmt) });
    }
  }
  return out;
}

/** One entry per member of the `Extension` union, with its fields. */
export function extensionTypes() {
  const file = path.join(ROOT, "packages/extension-system/extension-types.ts");
  const sf = parse(file);

  const named = (name) =>
    sf.statements.find((s) => ts.isTypeAliasDeclaration(s) && s.name.text === name);

  const fields = (literal) =>
    literal.members.filter(ts.isPropertySignature).map((m) => ({
      name: m.name.getText(sf),
      optional: !!m.questionToken,
      type: m.type ? m.type.getText(sf).replace(/\s+/g, " ") : "unknown",
      doc: doc(sf, m),
    }));

  const unwrap = (node) => (ts.isParenthesizedTypeNode(node) ? node.type : node);
  const literalOf = (node) => {
    const n = unwrap(node);
    if (ts.isTypeLiteralNode(n)) return n;
    if (ts.isIntersectionTypeNode(n)) return n.types.find(ts.isTypeLiteralNode);
    return undefined;
  };

  const base = named("ExtensionBase");
  const shared = base ? fields(literalOf(base.type)) : [];

  const ext = named("Extension");
  const members = ts.isUnionTypeNode(ext.type) ? ext.type.types : [ext.type];

  // Each member names a type alias of its own; its doc and fields live there.
  const types = members.map((member) => {
    const alias = ts.isTypeReferenceNode(member) ? named(member.typeName.getText(sf)) : undefined;
    const node = alias ? alias.type : member;
    const all = fields(literalOf(node));
    const typeField = all.find((f) => f.name === "type");
    return {
      type: typeField?.type.replace(/"/g, "") ?? "?",
      doc: alias ? doc(sf, alias) : docOfUnionMember(sf, member),
      fields: all.filter((f) => f.name !== "type"),
    };
  });

  const point = named("ExtensionPoint");
  return {
    shared,
    types,
    pointFields: point ? fields(literalOf(point.type)) : [],
    pointDoc: point ? doc(sf, point) : "",
  };
}

/**
 * Every reference to a point export outside extension-system/extension-points.ts, split into
 * the hosts that *read* the point (`useExtensionPoint(X)`,
 * `<Target extensionPoint={X} />`) and plain references, which are mostly
 * registrations naming the point via `X.id`. A point with neither is dead.
 */
const READERS = new Set(["useExtensionPoint", "extensionPoint", "extensionPoint"]);

export function pointReferences(names) {
  const out = new Map();
  const skip = path.join(ROOT, "packages/extension-system/extension-points.ts");

  const isRead = (node) => {
    // `{X}` or `{X(appId)}` as a JSX attribute value — a host rendering the slot.
    const jsx = ts.isCallExpression(node.parent) ? node.parent.parent : node.parent;
    if (ts.isJsxExpression(jsx) && ts.isJsxAttribute(jsx.parent)) return true;
    const parent = node.parent;
    const call = ts.isCallExpression(parent) && parent.arguments.includes(node)
      ? parent
      : ts.isCallExpression(parent) && ts.isCallExpression(parent.parent) && parent.parent.arguments.includes(parent)
        ? parent.parent
        : undefined;
    return (
      !!call &&
      ts.isIdentifier(call.expression) &&
      READERS.has(call.expression.text)
    );
  };

  const record = (name, kind, at) => {
    const entry = out.get(name) ?? { reads: new Set(), refs: new Set() };
    entry[kind].add(at);
    out.set(name, entry);
  };

  for (const file of sourceFiles()) {
    if (file === skip) continue;
    const sf = parse(file);
    /** `const point = somePoint ?? …`, or a `point = somePoint` parameter default — one hop. */
    const aliases = new Map();

    const visit = (node) => {
      if (ts.isIdentifier(node) && names.has(node.text) && !ts.isImportSpecifier(node.parent)) {
        record(node.text, isRead(node) ? "reads" : "refs", `${rel(file)}:${lineOf(sf, node)}`);
        for (const candidate of [node.parent, node.parent?.parent]) {
          if (!candidate) continue;
          const binds =
            ts.isVariableDeclaration(candidate) ||
            ts.isBindingElement(candidate) ||
            ts.isParameter(candidate);
          if (binds && ts.isIdentifier(candidate.name)) aliases.set(candidate.name.text, node.text);
        }
      }
      ts.forEachChild(node, visit);
    };
    visit(sf);

    const viaAlias = (node) => {
      if (
        ts.isCallExpression(node) &&
        ts.isIdentifier(node.expression) &&
        READERS.has(node.expression.text)
      ) {
        const arg = node.arguments[0];
        if (arg && ts.isIdentifier(arg) && aliases.has(arg.text)) {
          record(aliases.get(arg.text), "reads", `${rel(file)}:${lineOf(sf, node)}`);
        }
      }
      ts.forEachChild(node, viaAlias);
    };
    viaAlias(sf);
  }
  return new Map(
    [...out].map(([name, e]) => [name, { reads: [...e.reads], refs: [...e.refs] }]),
  );
}

/** id constant name -> literal string, from constants/index.ts. */
export function idConstants() {
  const file = path.join(SRC, "constants", "index.ts");
  const sf = parse(file);
  const out = new Map();
  for (const stmt of sf.statements) {
    if (!ts.isVariableStatement(stmt)) continue;
    for (const d of stmt.declarationList.declarations) {
      if (ts.isIdentifier(d.name) && d.initializer && ts.isStringLiteral(d.initializer)) {
        out.set(d.name.text, d.initializer.text);
      }
    }
  }
  return out;
}

/**
 * Modules that import `registerExtension` from the registry. Some call it at module
 * scope (the route layouts do), so they have to be imported for their
 * registrations to show up at all.
 */
export function registryImporters() {
  const out = [];
  for (const file of sourceFiles()) {
    const sf = parse(file);
    for (const stmt of sf.statements) {
      if (!ts.isImportDeclaration(stmt)) continue;
      if (!/extensions\/registry$/.test(stmt.moduleSpecifier.text ?? "")) continue;
      const named = stmt.importClause?.namedBindings;
      if (named && ts.isNamedImports(named) && named.elements.some((e) => e.name.text === "registerExtension")) {
        out.push("@/" + path.relative(SRC, file).replace(/\.tsx?$/, "").split(path.sep).join("/"));
      }
    }
  }
  return out;
}
