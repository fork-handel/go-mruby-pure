import { REPO_ROOT } from "./_root.mjs";
// Ban relative import specifiers and long aliases — this project addresses its
// own modules with the `@/` alias (tsconfig `paths`: `@/*` → `src/*`; metro's
// `resolver.alias` and jest's `moduleNameMapper` know only `@` and
// `@modules`, so `@/` is the one spelling every resolver agrees on).
//
// Relative paths are how the layout churn in this repo kept breaking: every
// time a component moved between `components/ui/`, `components/files/` and
// `components/`, dozens of `../../..` prefixes had to be recomputed, and a
// wrong one only surfaces at runtime. An alias is stable under a move. The
// long aliases (`@database/…`, `@queries/…`, …) are the same churn in
// another form: a second spelling that only babel's module-resolver
// understood, to be kept in sync across tsconfig, babel and metro by hand.
//
// AUTOFIXABLE: the fixer resolves the specifier against the importing file's
// directory and rewrites it as `@/<path from src>`, dropping the extension;
// long aliases rewrite to `@/<dir>/…` directly (`@typings` → `@/types`).
// Specifiers that resolve OUTSIDE src/ (e.g. `../../modules/file-provider`) are
// left alone — `@modules/` covers modules/.

import path from "node:path";

/** Aliased roots, longest path first. Keep in sync with tsconfig `paths`. */
const ROOTS = [
  { dir: "src", prefix: "@/" },
  { dir: "modules", prefix: "@modules/" },
];

/** `./foo`, `../foo` — but not `.` alone or a bare package name. */
const isRelative = (value) => value === "." || value === ".." || /^\.\.?\//.test(value);

/** Long aliases and the `src/` directory each stood for. `@typings` is the odd one. */
const LONG_ALIASES = {
  actions: "actions",
  commands: "commands",
  client: "client",
  components: "components",
  constants: "constants",
  context: "context",
  database: "database",
  hooks: "hooks",
  init: "init",
  managers: "managers",
  queries: "queries",
  store: "store",
  typings: "types",
  utils: "utils",
};

/** `@database/manager` -> `@plaatfm/core/database/manager`; scoped packages (`@nozbe/…`) are not aliases. */
function longAliasFor(value) {
  const match = value.match(/^@([a-z]+)((?:\/.*)?)$/);
  const dir = match && LONG_ALIASES[match[1]];
  return dir ? `@/${dir}${match[2]}` : null;
}

const quoted = (node, text) => `${node.raw?.[0] ?? '"'}${text}${node.raw?.[0] ?? '"'}`;

function aliasFor(context, value) {
  const fromDir = path.dirname(path.resolve(context.filename ?? context.getFilename()));
  const target = path.resolve(fromDir, value);
  const cwd = REPO_ROOT;

  for (const { dir, prefix } of ROOTS) {
    const rel = path.relative(path.resolve(cwd, dir), target);
    // Outside this root — `..` escapes it, an absolute result means another drive.
    if (rel.startsWith("..") || path.isAbsolute(rel)) continue;
    return `${prefix}${rel.split(path.sep).join("/")}`.replace(/\.(ts|tsx|js|jsx)$/, "");
  }
  return null;
}

export default {
  meta: {
    type: "problem",
    docs: { description: "use the @/ alias instead of relative paths or long aliases (@database/, @queries/, …)" },
    fixable: "code",
    schema: [],
    messages: {
      relative: "Use the `@/` alias: `{{alias}}` instead of `{{value}}`.",
      longAlias: "Use the `@/` alias: `{{alias}}` instead of the long alias `{{value}}`.",
      outside: "Relative import `{{value}}` points outside every aliased root (src/, modules/).",
    },
  },

  create(context) {
    const check = (node) => {
      const source = node.source ?? node.arguments?.[0];
      if (!source || source.type !== "Literal" || typeof source.value !== "string") return;

      const longAlias = longAliasFor(source.value);
      if (longAlias) {
        context.report({
          node: source,
          messageId: "longAlias",
          data: { alias: longAlias, value: source.value },
          fix: (fixer) => fixer.replaceText(source, quoted(source, longAlias)),
        });
        return;
      }
      if (!isRelative(source.value)) return;

      const alias = aliasFor(context, source.value);
      if (!alias) {
        context.report({ node: source, messageId: "outside", data: { value: source.value } });
        return;
      }

      context.report({
        node: source,
        messageId: "relative",
        data: { alias, value: source.value },
        fix: (fixer) => fixer.replaceText(source, quoted(source, alias)),
      });
    };

    return {
      ImportDeclaration: check,
      ExportNamedDeclaration: check,
      ExportAllDeclaration: check,
      ImportExpression: check,
    };
  },
};
