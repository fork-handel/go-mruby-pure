import { REPO_ROOT } from "./_root.mjs";
// Queries and the REST client never log, and never unwrap errors for logging.
//
// Logging lives at the action boundary: remote actions catch, call
// logDebug('error on <fn>', getFullErrorMessage(error)) and return {error};
// local actions logError('Failed <fn>', error). Below that boundary a log
// line fires twice (once here, once at the catch that reports the failure)
// or — worse, in queries — fires for errors the caller deliberately treats
// as empty results (the prepareDelete* catches). Rest methods throw
// ClientError and let the action layer be the one place that talks about
// the failure. getFullErrorMessage is part of that boundary too: below it,
// import isErrorWithStatusCode-style predicates if you must inspect an
// error, but never unwrap one for a log line that shouldn't exist.

const filenameOf = (context) => {
  const raw = String(context.filename ?? context.getFilename()).replaceAll("\\", "/");
  const cwd = String(REPO_ROOT).replaceAll("\\", "/").replace(/\/+$/, "");
  return raw.startsWith(`${cwd}/`) ? raw.slice(cwd.length + 1) : raw;
};

/** Imported names that belong to the action boundary, by source module. */
const BANNED_BY_SOURCE = {
  "@plaatfm/core/utils/log": new Set(["logDebug", "logError", "logWarning", "logInfo"]),
  "@plaatfm/core/utils/errors": new Set(["getFullErrorMessage"]),
};

export default {
  meta: {
    type: "suggestion",
    docs: {
      description:
        "no logging or error unwrapping below the action boundary: packages/core/queries/** and packages/core/client/rest/** never import log* or getFullErrorMessage",
    },
    schema: [],
    messages: {
      banned:
        "`{{name}}` belongs at the action boundary (packages/core/commands/** catches log and unwrap there). Queries and REST propagate errors untouched — remove this import.",
    },
  },

  create(context) {
    const relative = filenameOf(context);
    const inScope = relative.includes("packages/core/queries/") || /(?:^|\/)packages\/core\/client\/rest\/[^/]+\.[cm]?[jt]sx?$/.test(relative);
    if (!inScope || /\.(test|spec)\.[cm]?[jt]sx?$/.test(relative)) return {};

    return {
      ImportDeclaration(node) {
        const banned = BANNED_BY_SOURCE[node.source?.value];
        if (!banned) return;
        for (const specifier of node.specifiers) {
          const imported = specifier.imported?.name ?? specifier.imported?.value;
          if (imported && banned.has(imported)) {
            context.report({ node: specifier, messageId: "banned", data: { name: imported } });
          }
        }
      },
    };
  },
};
