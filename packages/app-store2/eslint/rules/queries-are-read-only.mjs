// Queries read; they never write.
//
// `queries/**` is the read doorway to the database: plain fetches and RxJS
// observables over records. A command call from a query inverts the layering
// (commands orchestrate queries, not the other way round) and can hide a write
// inside something the UI treats as a subscription. Operators are the write
// side of the database for the same reason.
const FORBIDDEN = [
    /^(?:@\/|\.\.\/|\.\/)?@?\/?actions(?:\/|$)/,
    /^(?:@\/|\.\.\/|\.\/)?@?\/?commands(?:\/|$)/,
    /^(?:@\/|\.\.\/|\.\/)?@?\/?database\/operator(?:\/|$)/,
    /^\.\.\/[^"]*\bcommands(?:\/|$)/,
    /^\.\.\/[^"]*\bdatabase\/operator(?:\/|$)/,
];

export default {
    meta: {
        type: 'problem',
        docs: {
            description: 'queries read data, they do not call commands or write operators',
        },
        schema: [],
        messages: {
            readOnly: '`queries/` is read-only: `{{source}}` belongs in a command or a component, not a query.',
        },
    },

    create(context) {
        const filename = String(context.filename ?? context.getFilename()).replaceAll('\\', '/');
        if (!filename.includes('/queries/') && !filename.startsWith('queries/')) {
            return {};
        }
        if (!/(^|\/)queries\//.test(filename)) return {};
        if (/\.(test|spec)\.[cm]?[jt]sx?$/.test(filename)) return {};

        return {
            ImportDeclaration(node) {
                if (node.importKind === 'type') return;
                const source = node.source.value;
                if (typeof source !== 'string') return;
                if (FORBIDDEN.some((pattern) => pattern.test(source))) {
                    context.report({node, messageId: 'readOnly', data: {source}});
                }
            },
        };
    },
};
