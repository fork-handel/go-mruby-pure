import {filenameOf, isTestFile, walk} from './_shared.mjs';

// Every catch in commands/ logs the error it caught, in the layer's form:
//
//   remote:  logDebug('error on <fn>', getFullErrorMessage(error));
//   local:   logError('Failed <fn>', error);
//
// The command boundary is where errors become `{error}` results and log lines;
// below it (queries, client) errors propagate untouched.
const LOG_CALLEES = new Set(['logDebug', 'logError', 'logWarning', 'logInfo']);

const isCallTo = (node, name) =>
    node?.type === 'CallExpression' && node.callee?.type === 'Identifier' && node.callee.name === name;

const firstArgString = (node) => {
    const arg = node.arguments[0];
    return typeof arg?.value === 'string' ? arg.value : null;
};

export default {
    meta: {
        type: 'suggestion',
        docs: {
            description:
                "command catches log the caught error: remote logDebug('error on <fn>', getFullErrorMessage(error)), local logError('Failed <fn>', error)",
        },
        schema: [],
        messages: {
            missingRemoteLog:
                "Remote command catches must logDebug('error on <fn>', getFullErrorMessage({{param}})) — the string names the command, the error is unwrapped for the log.",
            missingLocalLog:
                "Local command catches must log the caught error (logError('Failed <fn>', {{param}})) before returning it.",
        },
    },

    create(context) {
        const relative = filenameOf(context);
        if (!relative.startsWith('commands/') || isTestFile(relative)) return {};
        const remote = relative.startsWith('commands/remote/');

        return {
            CatchClause(node) {
                const param = node.param?.type === 'Identifier' ? node.param.name : null;
                let satisfied = false;
                walk(node.body, (child) => {
                    if (satisfied || child.type !== 'CallExpression' || child.callee?.type !== 'Identifier') return;
                    if (!param) return;
                    const callee = child.callee.name;
                    if (remote) {
                        const logged = firstArgString(child);
                        const unwrapped = child.arguments[1];
                        if (
                            callee === 'logDebug' &&
                            logged?.startsWith('error on ') &&
                            isCallTo(unwrapped, 'getFullErrorMessage') &&
                            unwrapped.arguments[0]?.type === 'Identifier' &&
                            unwrapped.arguments[0].name === param
                        ) {
                            satisfied = true;
                        }
                    } else if (
                        LOG_CALLEES.has(callee) &&
                        child.arguments.some((arg) => arg?.type === 'Identifier' && arg.name === param)
                    ) {
                        satisfied = true;
                    }
                });
                if (!satisfied) {
                    context.report({
                        node,
                        messageId: remote ? 'missingRemoteLog' : 'missingLocalLog',
                        data: {param: param ?? 'error'},
                    });
                }
            },
        };
    },
};
