import {filenameOf, isTestFile} from './_shared.mjs';

// `fetchOnly=true` is command-layer composition, never a screen's data mode.
//
// Remote commands take `fetchOnly = false` by default: boundary callers store
// to the database and render observe* results. `true` appears only *inside*
// `commands/remote/**`, where a parent command fetches transiently to decide
// and then stores the payload itself. Passing `true` from a screen/component
// means the payload never reaches the database.
const ALLOWED_ZONE = /^commands\/remote\//;
const REMOTE_ACTIONS = /^(?:@\/|\.\.\/|\.\/)?@?\/?commands\/remote(?:\/|$)/;

export default {
    meta: {
        type: 'problem',
        docs: {
            description:
                'fetchOnly=true (trailing literal true on a remote fetch* command) is confined to commands/remote/**, where a parent command fetches transiently and stores the payload itself; screens sync with the default false and render observe* results',
        },
        schema: [],
        messages: {
            fetchOnly:
                '`{{name}}(…, true)` passes fetchOnly=true outside `commands/remote/`. Fetching without storing is command-layer composition; at the screen boundary the sync default (false) applies and the view renders observe* over the database. Move this lookup into a semantic remote command.',
        },
    },

    create(context) {
        const relative = filenameOf(context);
        if (ALLOWED_ZONE.test(relative)) return {};
        if (isTestFile(relative)) return {};

        // local name -> imported name, for remote fetch* commands
        const fetchLocals = new Map();

        return {
            ImportDeclaration(node) {
                if (node.importKind === 'type') return;
                if (!REMOTE_ACTIONS.test(node.source?.value ?? '')) return;
                for (const specifier of node.specifiers) {
                    const imported = specifier.imported?.name ?? specifier.imported?.value;
                    if (typeof imported === 'string' && imported.startsWith('fetch') && specifier.local?.name) {
                        fetchLocals.set(specifier.local.name, imported);
                    }
                }
            },

            CallExpression(node) {
                if (node.callee?.type !== 'Identifier') return;
                const imported = fetchLocals.get(node.callee.name);
                if (!imported) return;
                const last = node.arguments[node.arguments.length - 1];
                if (last?.type === 'Literal' && last.value === true) {
                    context.report({
                        node: last,
                        messageId: 'fetchOnly',
                        data: {name: imported},
                    });
                }
            },
        };
    },
};
