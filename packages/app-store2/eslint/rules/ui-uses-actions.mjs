import {filenameOf, isTestFile} from './_shared.mjs';

// UI uses commands and queries, never the database layer.
//
// The data architecture is layered: `client/` talks to the server,
// `database/` persists, `queries/` reads and `commands/` writes. Screens and
// components sit on top and may touch only the last two doorways:
//
//     UI -> commands (writes) / queries (reads) -> database
//
// `@/database/components` is the composition root (providers), not data access,
// and type-only imports are erased at runtime, so both are allowed. The legacy
// `@/db` folder is database layer too — this rule is one more reason it goes
// away when commands are wired.
const UI_FILE = /^(?:app|components|screens|hooks)\//;
const ALLOWED = new Set(['@/database/components', '@database/components']);

const isDatabaseImport = (source) =>
    typeof source === 'string' &&
    !ALLOWED.has(source) &&
    (/^@\/?database(?:\/|$)/.test(source) ||
        /^@\/?db(?:\/|$)/.test(source) ||
        /^\.\.\/[^"]*\bdatabase(?:\/|$)/.test(source));

export default {
    meta: {
        type: 'problem',
        docs: {
            description: 'UI calls commands and queries, not the database layer directly',
        },
        schema: [],
        messages: {
            uiUsesActions:
                'UI uses commands and queries, not `{{source}}` directly. Move this into a command (`@/commands/…`) or a query (`@/queries/…`) and call that.',
        },
    },

    create(context) {
        const filename = filenameOf(context);
        if (!UI_FILE.test(filename)) return {};
        if (isTestFile(filename)) return {};

        const report = (node, source) => context.report({node, messageId: 'uiUsesActions', data: {source}});

        return {
            ImportDeclaration(node) {
                if (node.importKind === 'type') return;
                const source = node.source.value;
                if (typeof source === 'string' && isDatabaseImport(source)) {
                    report(node, source);
                }
            },

            ImportExpression(node) {
                const source = node.source;
                if (source.type === 'Literal' && isDatabaseImport(source.value)) {
                    report(node, source.value);
                }
            },

            CallExpression(node) {
                if (node.callee.type !== 'Identifier' || node.callee.name !== 'require') return;
                const [source] = node.arguments;
                if (source?.type === 'Literal' && isDatabaseImport(source.value)) {
                    report(node, source.value);
                }
            },
        };
    },
};
