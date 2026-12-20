#!/usr/bin/env node
// Removes comments from JS/TS files in place. Arguments are files or
// directories; directories are walked. Uses the TypeScript scanner, so
// `//` inside a string, template literal, regex or JSX text is left alone.
import fs from "node:fs";
import path from "node:path";
import ts from "typescript";

const EXTS = new Set([".js", ".jsx", ".mjs", ".cjs", ".ts", ".tsx", ".mts", ".cts"]);
const SKIP = new Set(["node_modules", "dist", "build", "generated"]);

const KIND = {
  ".js": ts.ScriptKind.JS,
  ".cjs": ts.ScriptKind.JS,
  ".mjs": ts.ScriptKind.JS,
  ".jsx": ts.ScriptKind.JSX,
  ".ts": ts.ScriptKind.TS,
  ".mts": ts.ScriptKind.TS,
  ".cts": ts.ScriptKind.TS,
  ".tsx": ts.ScriptKind.TSX,
};

function collect(target) {
  if (!fs.existsSync(target)) throw new Error(`no such path: ${target}`);
  if (fs.statSync(target).isFile()) return EXTS.has(path.extname(target)) ? [target] : [];
  const out = [];
  for (const e of fs.readdirSync(target, { withFileTypes: true })) {
    if (e.name.startsWith(".") || SKIP.has(e.name)) continue;
    const full = path.join(target, e.name);
    if (e.isDirectory()) out.push(...collect(full));
    else if (EXTS.has(path.extname(e.name))) out.push(full);
  }
  return out;
}

/**
 * Every comment in the file, plus any `{/* ... *\/}` container, which has to go
 * whole or it leaves an empty `{}` behind.
 *
 * A comment is trivia of some token, but leading trivia is only collected after
 * a line break, so a same-line `// x` has to be picked up as the previous
 * token's trailing trivia. JsxText content is a token rather than trivia, so
 * ranges landing inside one are text -- `<Text>a // b</Text>` keeps its text.
 */
function comments(file, text) {
  const sf = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, KIND[path.extname(file)]);
  const jsxText = [];
  const containers = [];
  const tokens = [];

  const visit = (node) => {
    if (node.kind === ts.SyntaxKind.JsxText) jsxText.push([node.pos, node.end]);
    else if (ts.isJsxExpression(node) && !node.expression) containers.push([node.pos, node.end]);
    else tokens.push(node);
    for (const child of node.getChildren(sf)) visit(child);
  };
  visit(sf);

  const inside = (spans, pos) => spans.some(([from, to]) => pos >= from && pos < to);
  const found = new Map();
  for (const node of tokens) {
    const ranges = [
      ...(ts.getLeadingCommentRanges(text, node.pos) ?? []),
      ...(ts.getTrailingCommentRanges(text, node.end) ?? []),
    ];
    for (const r of ranges) {
      if (r.pos === 0 && text.startsWith("#!")) continue;
      if (inside(jsxText, r.pos) || inside(containers, r.pos)) continue;
      found.set(r.pos, { pos: r.pos, end: r.end });
    }
  }
  for (const [pos, end] of containers) found.set(pos, { pos, end });
  return [...found.values()].sort((a, b) => b.pos - a.pos);
}

/**
 * A comment alone on its line takes the line with it; one at the end of a line
 * takes the whitespace that preceded it. An inline comment leaves a space
 * behind only when dropping it would weld two words together.
 */
function strip(text, ranges) {
  let out = text;
  for (const r of ranges) {
    let [start, end] = [r.pos, r.end];
    const lineStart = out.lastIndexOf("\n", start - 1) + 1;
    const blankBefore = out.slice(lineStart, start).trim() === "";
    let after = end;
    while (after < out.length && (out[after] === " " || out[after] === "\t")) after++;
    const toEol = after >= out.length || out[after] === "\n";

    let fill = "";
    if (blankBefore && toEol) {
      start = lineStart;
      end = after < out.length ? after + 1 : after;
    } else if (toEol) {
      while (start > lineStart && (out[start - 1] === " " || out[start - 1] === "\t")) start--;
      end = after;
    } else {
      // Mid-line: close the gap, but keep the indentation of a comment that
      // opened the line, and keep one space if two words would weld together.
      if (!blankBefore) while (start > lineStart && (out[start - 1] === " " || out[start - 1] === "\t")) start--;
      end = after;
      const [before, behind] = [out[start - 1] ?? "", out[end] ?? ""];
      if (/[\w$]/.test(before) && /[\w$]/.test(behind)) fill = " ";
    }
    out = out.slice(0, start) + fill + out.slice(end);
  }
  return out;
}

const targets = process.argv.slice(2);
if (targets.length === 0) {
  console.error("usage: node hack/strip-comments.mjs <file|dir>...");
  process.exit(1);
}

let changed = 0;
for (const file of [...new Set(targets.flatMap(collect))]) {
  const text = fs.readFileSync(file, "utf8");
  const ranges = comments(file, text);
  if (ranges.length === 0) continue;
  const out = strip(text, ranges);
  if (out === text) continue;
  fs.writeFileSync(file, out);
  console.log(`${file} — ${ranges.length} comment${ranges.length === 1 ? "" : "s"}`);
  changed++;
}
console.log(`${changed} file${changed === 1 ? "" : "s"} changed`);
