import { REPO_ROOT } from "./_root.mjs";
// WatermelonDB's query builder is reachable only through `packages/core/queries/`.
//
// `ui-uses-actions` already keeps `@plaatfm/core/database` imports out of UI files, but
// `@nozbe/watermelondb` itself is the side door: a component, route, hook or
// extension importing `{Q}` can write `Q.where(...)` inline and skip the
// query layer — the column lists, the single-record unwraps, and the
// `observe*` narrowing that layer exists to centralize (mattermost-mobile
// components receive observables from `@queries/...` via `withObservables`;
// they never build queries).
//
// Value imports of the package's main entry are therefore confined to the
// layers that are allowed to touch the database directly:
//
//     packages/core/queries/**   the doorway: builds every Query/Observable
//     packages/core/database/**  manager, operator, models, subscriptions
//     packages/core/commands/**   orchestrates reads/writes around the queries
//
// Type-only imports (`import type {Database}`, inline `type` specifiers) are
// erased at runtime and allowed everywhere. Subpaths are not this rule's
// business: `@nozbe/watermelondb/react` (`withDatabase`/`withObservables`)
// is the composition root that binds components to the observables the query
// layer produces, and `@nozbe/watermelondb/Model`/`/Database` type subpaths
// carry no query builder.

const ALLOWED_ZONE = /^packages\/core\/(?:queries|database|commands)\//;
const MAIN_ENTRY = "@nozbe/watermelondb";

const filenameOf = (context) => {
  const raw = String(context.filename ?? context.getFilename()).replaceAll("\\", "/");
  const cwd = String(REPO_ROOT).replace(/\/+$/, "");
  return raw.startsWith(`${cwd}/`) ? raw.slice(cwd.length + 1) : raw;
};

export default {
  meta: {
    type: "problem",
    docs: {
      description:
        "value imports of @nozbe/watermelondb (Q, Database) belong to packages/core/queries, packages/core/database and packages/core/commands only — UI reads through the query layer (observe*/withObservables), never builds queries itself; type-only imports are allowed everywhere",
    },
    schema: [],
    messages: {
      outsideQueries:
        "`{{name}}` from `@nozbe/watermelondb` puts WatermelonDB's query builder outside the query layer. `packages/core/queries/` is the doorway: add/reuse an `observe*`/`query*`/`get*` there and inject the observable with `withObservables` (type-only imports of Database/Model stay legal anywhere).",
    },
  },

  create(context) {
    const relative = filenameOf(context);
    if (ALLOWED_ZONE.test(relative)) return {};
    if (/\.(test|spec)\.[cm]?[jt]sx?$/.test(relative)) return {};

    const report = (node, name) => context.report({ node, messageId: "outsideQueries", data: { name } });

    return {
      ImportDeclaration(node) {
        if (node.importKind === "type" || node.source?.value !== MAIN_ENTRY) return;
        for (const specifier of node.specifiers) {
          if (specifier.importKind === "type") continue;
          const name =
            specifier.imported?.name ?? specifier.imported?.value ?? specifier.local?.name ?? MAIN_ENTRY;
          report(specifier, String(name));
        }
      },

      ImportExpression(node) {
        if (node.source?.type === "Literal" && node.source.value === MAIN_ENTRY) {
          report(node.source, MAIN_ENTRY);
        }
      },

      CallExpression(node) {
        if (node.callee.type !== "Identifier" || node.callee.name !== "require") return;
        const [source] = node.arguments;
        if (source?.type === "Literal" && source.value === MAIN_ENTRY) {
          report(source, MAIN_ENTRY);
        }
      },
    };
  },
};
