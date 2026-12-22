import { REPO_ROOT } from "./_root.mjs";
// Every catch in packages/core/commands/ logs the error it caught, in the layer's form:
//
//   remote:  logDebug('error on <fn>', getFullErrorMessage(error));
//   local:   logError('Failed <fn>', error);
//
// The action boundary is where errors become {error} results and log lines;
// below it (queries, rest) errors propagate untouched, above it nobody else
// logs them. A catch that swallows, or logs the raw error in a remote action,
// breaks the pairing the error-path tests assert on (logDebug +
// getFullErrorMessage are automocked in remote action tests).

const filenameOf = (context) => {
  const raw = String(context.filename ?? context.getFilename()).replaceAll("\\", "/");
  const cwd = String(REPO_ROOT).replaceAll("\\", "/").replace(/\/+$/, "");
  return raw.startsWith(`${cwd}/`) ? raw.slice(cwd.length + 1) : raw;
};

const LOG_CALLEES = new Set(["logDebug", "logError", "logWarning", "logInfo"]);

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

const isCallTo = (node, name) => node?.type === "CallExpression" && node.callee?.type === "Identifier" && node.callee.name === name;

const firstArgString = (node) => {
  const arg = node.arguments[0];
  return typeof arg?.value === "string" ? arg.value : null;
};

export default {
  meta: {
    type: "suggestion",
    docs: {
      description:
        "actions catches log the caught error: remote logDebug('error on <fn>', getFullErrorMessage(error)), local logError('Failed <fn>', error)",
    },
    schema: [],
    messages: {
      missingRemoteLog:
        "Remote action catches must logDebug('error on <fn>', getFullErrorMessage({{param}})) — the string names the action, the error is unwrapped for the log.",
      missingLocalLog:
        "Local action catches must log the caught error (logError('Failed <fn>', {{param}})) before returning it.",
    },
  },

  create(context) {
    const relative = filenameOf(context);
    if (!relative.includes("packages/core/commands/") || /\.(test|spec)\.[cm]?[jt]sx?$/.test(relative)) return {};
    const remote = relative.includes("packages/core/commands/remote/");

    return {
      CatchClause(node) {
        const param = node.param?.type === "Identifier" ? node.param.name : null;
        let satisfied = false;
        walk(node.body, (child) => {
          if (satisfied || child.type !== "CallExpression" || child.callee?.type !== "Identifier") return;
          if (!param) return;
          const callee = child.callee.name;
          if (remote) {
            const logged = firstArgString(child);
            const unwrapped = child.arguments[1];
            if (
              callee === "logDebug" &&
              logged?.startsWith("error on ") &&
              isCallTo(unwrapped, "getFullErrorMessage") &&
              unwrapped.arguments[0]?.type === "Identifier" &&
              unwrapped.arguments[0].name === param
            ) {
              satisfied = true;
            }
          } else if (
            LOG_CALLEES.has(callee) &&
            child.arguments.some((arg) => arg?.type === "Identifier" && arg.name === param)
          ) {
            satisfied = true;
          }
        });
        if (!satisfied) {
          context.report({
            node,
            messageId: remote ? "missingRemoteLog" : "missingLocalLog",
            data: { param: param ?? "error" },
          });
        }
      },
    };
  },
};
