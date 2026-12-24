import {filenameOf, isTestFile} from './_shared.mjs';

// Queries and the REST client never log, and never unwrap errors for logging.
//
// Logging lives at the command boundary: remote commands catch, call
// `logDebug('error on <fn>', getFullErrorMessage(error))` and return `{error}`;
// local commands `logError('Failed <fn>', error)`. Below that boundary a log
// line fires twice or — in queries — for errors deliberately treated as empty.
const LOG_SOURCE = /(?:^|\/)utils\/log$/;
const ERRORS_SOURCE = /(?:^|\/)utils\/errors$/;
const LOG_NAMES = new Set(['logDebug', 'logError', 'logWarning', 'logInfo']);

export default {
    meta: {
        type: 'suggestion',
        docs: {
            description:
                'no logging or error unwrapping below the command boundary: queries/** and client/** never import log* or getFullErrorMessage (utils/log, utils/errors)',
        },
        schema: [],
        messages: {
            banned: '`{{name}}` belongs at the command boundary (commands/** catches log and unwrap there). Queries and the REST client propagate errors untouched — remove this import.',
        },
    },

    create(context) {
        const relative = filenameOf(context);
        const inScope = relative.startsWith('queries/') || relative.startsWith('client/');
        if (!inScope || isTestFile(relative)) return {};

        return {
            ImportDeclaration(node) {
                const source = node.source?.value;
                if (typeof source !== 'string') return;
                const isLog = LOG_SOURCE.test(source);
                const isErrors = ERRORS_SOURCE.test(source);
                if (!isLog && !isErrors) return;
                for (const specifier of node.specifiers) {
                    const imported = specifier.imported?.name ?? specifier.imported?.value;
                    if (!imported) continue;
                    if ((isLog && LOG_NAMES.has(imported)) || (isErrors && imported === 'getFullErrorMessage')) {
                        context.report({
                            node: specifier,
                            messageId: 'banned',
                            data: {name: imported},
                        });
                    }
                }
            },
        };
    },
};
