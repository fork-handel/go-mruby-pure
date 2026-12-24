import {filenameOf, isTestFile} from './_shared.mjs';

// WatermelonDB's query builder is reachable only through `queries/`.
//
// Value imports of `@nozbe/watermelondb`'s main entry are therefore confined to:
//
//     queries/**    the doorway: builds every Query/Observable
//     database/**   manager, operator, models, subscriptions
//     commands/**   orchestrates reads/writes around the queries
//
// Type-only imports are erased at runtime and allowed everywhere. Subpaths are
// not this rule's business: `@nozbe/watermelondb/react`
// (`withDatabase`/`withObservables`) binds components to the observables the
// query layer produces.
const ALLOWED_ZONE = /^(?:queries|database|commands)\//;
const MAIN_ENTRY = '@nozbe/watermelondb';

export default {
    meta: {
        type: 'problem',
        docs: {
            description:
                'value imports of @nozbe/watermelondb (Q, Database) belong to queries/, database/ and commands/ only — UI reads through the query layer (observe*/withObservables), never builds queries itself; type-only imports are allowed everywhere',
        },
        schema: [],
        messages: {
            outsideQueries:
                "`{{name}}` from `@nozbe/watermelondb` puts WatermelonDB's query builder outside the query layer. `queries/` is the doorway: add/reuse an `observe*`/`query*`/`get*` there and inject the observable with `withObservables` (type-only imports of Database/Model stay legal anywhere).",
        },
    },

    create(context) {
        const relative = filenameOf(context);
        if (ALLOWED_ZONE.test(relative)) return {};
        if (isTestFile(relative)) return {};

        const report = (node, name) => context.report({node, messageId: 'outsideQueries', data: {name}});

        return {
            ImportDeclaration(node) {
                if (node.importKind === 'type' || node.source?.value !== MAIN_ENTRY) {
                    return;
                }
                for (const specifier of node.specifiers) {
                    if (specifier.importKind === 'type') continue;
                    const name =
                        specifier.imported?.name ?? specifier.imported?.value ?? specifier.local?.name ?? MAIN_ENTRY;
                    report(specifier, String(name));
                }
            },

            ImportExpression(node) {
                if (node.source?.type === 'Literal' && node.source.value === MAIN_ENTRY) {
                    report(node.source, MAIN_ENTRY);
                }
            },

            CallExpression(node) {
                if (node.callee.type !== 'Identifier' || node.callee.name !== 'require') return;
                const [source] = node.arguments;
                if (source?.type === 'Literal' && source.value === MAIN_ENTRY) {
                    report(source, MAIN_ENTRY);
                }
            },
        };
    },
};
