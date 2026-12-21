#!/usr/bin/env node
// Generates docs/generated/* from the code itself: the extension points, the
// extension types, every extension registered at boot, the app manifests, and
// the problems that fall out of the graph.
//
//   pnpm run docs    write (with typedoc)
//   --check          don't write; fail if the committed output is stale
//   --strict         also fail if the graph has problems
//
// `kremlin/extension-graph` runs it with both flags, so `pnpm lint` is the gate.

import fs from "node:fs";
import path from "node:path";
import { load, failures, ROOT } from "./extension-docs/load.mjs";
import * as ast from "./extension-docs/ast.mjs";
import { describe, summarize } from "./extension-docs/describe.mjs";

const OUT = path.join(ROOT, "docs/generated");
const check = process.argv.includes("--check");
const strict = process.argv.includes("--strict");

// ------------------------------------------------------------- the graph ---

const registry = load("@plaatfm/extension-system/extension-types");
const registrations = [];
const origRegister = registry.registerExtension;
registry.registerExtension = (...extensions) => {
  const frame = new Error().stack.split("\n").slice(2).find((l) => l.includes(`${path.sep}src${path.sep}`) || l.includes(`${path.sep}packages${path.sep}`));
  // `at fn (/path:1:2)` for a call inside a function, `at /path:1:2` at module scope.
  const at = /^at (?:(.+?) \()?(.*?):\d+:\d+\)?$/.exec(frame?.trim() ?? "");
  const from = at ? { fn: at[1] ?? "module scope", file: path.relative(ROOT, at[2]) } : null;
  for (const ext of extensions) registrations.push({ ext, from, phase });
  return origRegister(...extensions);
};

let phase = "boot";
load("@/extensions/load").loadExtensions();

// Route layouts call `registerExtension()` at module scope, so their extensions only
// exist once the module is imported.
phase = "module";
for (const spec of ast.registryImporters()) {
  try {
    load(spec);
  } catch (err) {
    failures.push({ file: spec, error: String(err?.message ?? err) });
  }
}

// Every app that registered from its own definition -- there is no separate
// manifest list, and an app that is not defined cannot appear here.
const manifests = Object.values(load("@/store/apps_store").getAppsState().apps);
const pointsModule = load("@plaatfm/extension-system/extension-points");

const declarations = ast.pointDeclarations();
const references = ast.pointReferences(new Set(declarations.keys()));
const types = ast.extensionTypes();
const idConstants = ast.idConstants();

/** The point table names each id with a constant declared beside it. */
const nameOfId = new Map(
  Object.entries(pointsModule)
    .filter(([, value]) => typeof value === "string")
    .map(([name, id]) => [id, name]),
);

const points = pointsModule.POINTS.map((point) => {
  const name = nameOfId.get(point.id);
  const declaration = declarations.get(name) ?? {};
  return {
    ...point,
    name,
    names: [name],
    declaredAt: `${declaration.file}:${declaration.line}`,
    doc: declaration.doc,
    readBy: [...(references.get(name)?.reads ?? [])],
    referencedAt: [...(references.get(name)?.refs ?? [])],
  };
});

const pointIds = new Set(points.map((p) => p.id));

/** Extensions without `extensionPointIds` match every point of their type. */
const wildcards = registrations.filter((r) => !r.ext.extensionPointIds?.length);
const extensionsAt = (point) => [
  ...registrations.filter((r) => r.ext.extensionPointIds?.includes(point.id)),
  ...wildcards.filter((r) => r.ext.type === point.extensionType),
];

for (const point of points) point.extensions = extensionsAt(point);

// -------------------------------------------------------------- problems ---

const problems = [];
/** A host with nothing registered is a slot waiting for a contribution, not a fault. */
const emptySlots = [];
/** `@awaitingHost <why>` in the point's JSDoc: declared before the host exists, on purpose. */
const awaitingHost = [];
for (const point of points) {
  const name = `\`${point.names.join("`, `")}\` (${point.id})`;
  const awaiting = /@awaitingHost\s+([\s\S]*)/.exec(point.doc ?? "");
  if (awaiting && !point.readBy.length) {
    awaitingHost.push({ point, why: awaiting[1].trim() });
  } else if (!point.readBy.length && !point.referencedAt.length) {
    problems.push(`point ${name} is declared but never used at all`);
  } else if (!point.readBy.length) {
    problems.push(`point ${name} has ${point.extensions.length} extensions but no host reads it`);
  } else if (!point.extensions.length) {
    emptySlots.push(point);
  }
}
for (const { ext, from } of registrations) {
  for (const target of ext.extensionPointIds ?? []) {
    if (!pointIds.has(target)) {
      problems.push(`\`${ext.id}\` (${from?.file}) targets \`${target}\`, which no point declares`);
    }
  }
}
const registeredIds = new Set(registrations.map((r) => r.ext.id));
for (const { ext, from } of registrations) {
  if (!/^(app\.|global\.|com\.github\.opencloud-eu\.)/.test(ext.id)) {
    problems.push(`\`${ext.id}\` (${from?.file}) is not a namespaced id — a third party can't target it`);
  }
}
for (const [name, literal] of idConstants) {
  if (!literal.startsWith("com.github.opencloud-eu.") && !literal.startsWith("app.")) continue;
  const used =
    registeredIds.has(literal) ||
    pointIds.has(literal) ||
    [...registeredIds, ...pointIds].some((id) => id.startsWith(literal));
  if (!used) problems.push(`id constant \`${name}\` (${literal}) is not registered or declared anywhere`);
}
for (const f of failures) problems.push(`\`${f.file}\` threw on import and was stubbed: ${f.error}`);

// ----------------------------------------------------------------- write ---

const HEADER = "<!-- Generated by hack/gen-extension-docs.mjs. Do not edit. -->\n";
const cell = (v) => String(v ?? "").replaceAll("|", "\\|").replaceAll("\n", " ");
const code = (v) => (v ? `\`${cell(v)}\`` : "—");
const list = (v) => (v.length ? v.map((x) => `\`${cell(x)}\``).join("<br>") : "—");

const table = (headers, rows) =>
  [
    `| ${headers.join(" | ")} |`,
    `|${headers.map(() => "---").join("|")}|`,
    ...rows.map((r) => `| ${r.join(" | ")} |`),
  ].join("\n");

function pointsDoc() {
  const row = (p) => [
    code(p.id),
    code(p.extensionType),
    p.multiple ? "many" : "one",
    p.userPreference ? cell(p.userPreference.label) : "—",
    String(p.extensions.length),
    list(p.readBy),
  ];
  const headers = ["id", "type", "slots", "user preference", "extensions", "read by"];

  return [
    HEADER,
    "# Extension points",
    "",
    `${points.length} points, filled by ${registrations.length} registered extensions.`,
    "",
    table(headers, points.map(row)),
    "",
    "## Documented points",
    "",
    ...points
      .filter((p) => p.doc)
      .map((p) => `- \`${p.names.join("`, `")}\` — ${p.doc}`),
    "",
    "## Awaiting a host",
    "",
    "Declared before anything reads them, with the reason recorded at the declaration.",
    "",
    awaitingHost.length
      ? awaitingHost.map(({ point, why }) => `- \`${point.id}\` — ${why}`).join("\n")
      : "None.",
    "",
    "## Empty slots",
    "",
    "Read by a host, nothing registered — a slot waiting for a contribution.",
    "",
    emptySlots.length
      ? emptySlots.map((p) => `- \`${p.id}\` (\`${p.extensionType}\`) — ${list(p.readBy)}`).join("\n")
      : "None.",
    "",
    "## Problems",
    "",
    problems.length ? problems.map((p) => `- ${p}`).join("\n") : "None.",
    "",
  ].join("\n");
}

function typesDoc() {
  const fieldTable = (fields) =>
    table(
      ["field", "type", "required", "notes"],
      fields.map((f) => [code(f.name), code(f.type), f.optional ? "" : "yes", cell(f.doc) || "—"]),
    );

  return [
    HEADER,
    "# Extension types",
    "",
    "The `Extension` union in `packages/extension-system/extension-types.ts`. Every member carries the",
    "fields below plus the shared ones.",
    "",
    "## Shared fields",
    "",
    fieldTable(types.shared),
    "",
    "## `ExtensionPoint`",
    "",
    types.pointDoc ? types.pointDoc + "\n" : "",
    fieldTable(types.pointFields),
    "",
    ...types.types.flatMap((t) => {
      const used = registrations.filter((r) => r.ext.type === t.type).length;
      return [
        `## \`${t.type}\``,
        "",
        t.doc ? t.doc + "\n" : "",
        `${used} registered, at ${points.filter((p) => p.extensionType === t.type).length} points.`,
        "",
        fieldTable(t.fields),
        "",
      ];
    }),
  ].join("\n");
}

function extensionsDoc() {
  const row = ({ ext, from, phase }) => [
    code(ext.id),
    code(ext.type),
    list(ext.extensionPointIds ?? []),
    cell(summarize(describe(ext))) || "—",
    code(from ? `${from.file} (${from.fn})` : ""),
    phase === "boot" ? "boot" : "on import",
  ];
  const headers = ["id", "type", "points", "config", "registered by", "when"];

  const byType = new Map();
  for (const r of registrations) byType.set(r.ext.type, [...(byType.get(r.ext.type) ?? []), r]);

  return [
    HEADER,
    "# Registered extensions",
    "",
    `${registrations.length} extensions, as \`registerBuiltins()\` registers them at boot.`,
    "A blank `points` column means the extension matches every point of its type;",
    "`when` says whether it lands in `registerBuiltins()` or on a route module's import.",
    "",
    ...[...byType].sort().flatMap(([type, rows]) => [
      `## \`${type}\` (${rows.length})`,
      "",
      table(headers, rows.map(row)),
      "",
    ]),
  ].join("\n");
}

function appsDoc() {
  const row = (app) => [
    code(app.id),
    cell(app.name),
    code(app.icon),
    String((app.extensions ?? []).length),
    code(app.defaultExtension),
  ];
  return [
    HEADER,
    "# App manifests",
    "",
    "Each app's own `appInfo`, as its definition declares it — the third contribution surface. An app's `extensions`",
    "are the file types it claims: they drive which app opens a file, what `+ New`",
    "can create, and which icon a file type gets.",
    "",
    table(["id", "name", "icon", "claimed types", "default type"], manifests.map(row)),
    "",
    ...manifests
      .filter((a) => (a.extensions ?? []).length)
      .flatMap((a) => [
        `## \`${a.id}\``,
        "",
        table(
          ["extension", "label", "kind", "new file", "icon"],
          (a.extensions ?? []).map((e) => [
            code(e.extension),
            cell(e.label ?? e.name ?? ""),
            code(e.type ?? "file"),
            e.newFileMenu || e.createFileHandler ? "yes" : "",
            code(e.icon ?? ""),
          ]),
        ),
        "",
      ]),
  ].join("\n");
}

const json = {
  points: points.map((p) => ({
    names: p.names,
    id: p.id,
    extensionType: p.extensionType,
    multiple: !!p.multiple,
    perApp: !!p.perApp,
    appId: p.appId,
    userPreference: p.userPreference ?? null,
    declaredAt: p.declaredAt,
    doc: p.doc || null,
    readBy: p.readBy,
    referencedAt: p.referencedAt,
    extensions: p.extensions.map((r) => r.ext.id),
  })),
  types: types.types,
  extensions: registrations.map((r) => ({
    id: r.ext.id,
    type: r.ext.type,
    extensionPointIds: r.ext.extensionPointIds ?? null,
    registeredBy: r.from,
    registeredDuring: r.phase,
    config: describe(r.ext),
  })),
  apps: manifests.map((a) => ({
    id: a.id,
    name: a.name,
    icon: a.icon,
    defaultExtension: a.defaultExtension ?? null,
    extensions: (a.extensions ?? []).map((e) => ({
      extension: e.extension,
      label: e.label ?? null,
      type: e.type ?? "file",
      icon: e.icon ?? null,
    })),
  })),
  emptySlots: emptySlots.map((p) => p.id),
  awaitingHost: awaitingHost.map(({ point, why }) => ({ id: point.id, why })),
  problems,
};

const files = {
  "extension-points.md": pointsDoc(),
  "extension-types.md": typesDoc(),
  "extensions.md": extensionsDoc(),
  "apps.md": appsDoc(),
  "extensions.json": JSON.stringify(json, null, 2) + "\n",
};

fs.mkdirSync(OUT, { recursive: true });
const stale = [];
for (const [name, content] of Object.entries(files)) {
  const file = path.join(OUT, name);
  const current = fs.existsSync(file) ? fs.readFileSync(file, "utf8") : null;
  if (current === content) continue;
  if (check) stale.push(path.relative(ROOT, file));
  else fs.writeFileSync(file, content);
}

console.log(
  `${check ? "checked" : "wrote"} ${Object.keys(files).length} files — ` +
    `${points.length} points, ${registrations.length} extensions, ${problems.length} problems`,
);
for (const p of problems) console.error(`  ${p}`);
if (stale.length) {
  console.error(`stale, run \`pnpm run docs\`:\n${stale.map((f) => `  ${f}`).join("\n")}`);
}
if (stale.length || (strict && problems.length)) process.exit(1);
