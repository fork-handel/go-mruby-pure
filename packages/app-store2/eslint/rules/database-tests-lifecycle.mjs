import {denoTestName, filenameOf, isTestFile} from './_shared.mjs';

// Database tests pair every DatabaseManager.initDatabase with a matching
// DatabaseManager.deleteDatabase/closeDatabase in the same scope (root app:
// init in beforeEach, destroyServerDatabase in afterEach). Deno.test has no
// hooks, so the pairing is by enclosing scope:
//
//   Deno.test("…", async () => {
//       const { database } = await DatabaseManager.initDatabase(dbKey);
//       try { … } finally { DatabaseManager.deleteDatabase(dbKey); }
//   });
//
// An init inside a shared setup helper needs its delete in that helper or in
// a cleanup/teardown/reset helper. Init at module scope never pairs cleanly.
const DESTROYS = new Set(['deleteDatabase', 'closeDatabase', 'destroyDatabase']);
const CLEANUP_NAME = /clean|teardown|reset|destroy|dispose/i;

/** Nearest enclosing Deno.test call, function, or module scope for a node. */
function enclosingScope(context, node) {
    const ancestors = context.sourceCode.getAncestors(node);
    for (let i = ancestors.length - 1; i >= 0; i--) {
        const ancestor = ancestors[i];
        if (ancestor.type === 'CallExpression' && denoTestName(ancestor) !== null) {
            return {kind: 'test', call: ancestor};
        }
        if (
            ancestor.type === 'ArrowFunctionExpression' ||
            ancestor.type === 'FunctionExpression' ||
            ancestor.type === 'FunctionDeclaration'
        ) {
            const parent = ancestors[i - 1];
            // The callback of a Deno.test / t.step is part of that test's scope, not a helper.
            if (parent?.type === 'CallExpression' && denoTestName(parent) !== null) {
                return {kind: 'test', call: parent};
            }
            if (
                parent?.type === 'CallExpression' &&
                parent.callee?.type === 'MemberExpression' &&
                parent.callee.property?.name === 'step'
            ) {
                continue;
            }
            let name = ancestor.id?.name ?? null;
            if (!name && ancestor.parent?.type === 'VariableDeclarator') {
                name = ancestor.parent.id?.name ?? null;
            }
            return {kind: 'helper', fn: ancestor, name};
        }
    }
    return {kind: 'module', call: null};
}

function managerCall(node, method) {
    return (
        node.type === 'CallExpression' &&
        node.callee?.type === 'MemberExpression' &&
        node.callee.object?.name === 'DatabaseManager' &&
        node.callee.property?.name === method
    );
}

export default {
    meta: {
        type: 'suggestion',
        docs: {
            description:
                'database tests pair DatabaseManager.initDatabase with deleteDatabase/closeDatabase in the same Deno.test (or setup/cleanup helper)',
        },
        schema: [],
        messages: {
            missingInTest:
                'DatabaseManager.initDatabase inside a test needs DatabaseManager.deleteDatabase in the same test, so the database does not leak into later suites.',
            missingInHelper:
                'DatabaseManager.initDatabase inside a helper needs DatabaseManager.deleteDatabase in that helper or in a cleanup/teardown/reset helper.',
            initOutsideTest:
                'DatabaseManager.initDatabase belongs inside a Deno.test (with deleteDatabase in the same test) — not at module scope.',
        },
    },

    create(context) {
        const relative = filenameOf(context);
        if (!isTestFile(relative)) return {};
        if (!(relative.startsWith('queries/') || relative.startsWith('commands/'))) return {};
        if (relative.startsWith('database/manager/')) return {};

        const inits = [];
        const destroys = [];

        return {
            CallExpression(node) {
                if (managerCall(node, 'initDatabase') || managerCall(node, 'init')) {
                    inits.push({node, ...enclosingScope(context, node)});
                }
                const method = node.callee?.property?.name;
                if (method && DESTROYS.has(method) && managerCall(node, method)) {
                    destroys.push({node, ...enclosingScope(context, node)});
                }
            },

            'Program:exit'() {
                for (const init of inits) {
                    if (init.kind === 'test') {
                        if (!destroys.some((d) => d.kind === 'test' && d.call === init.call)) {
                            context.report({node: init.node, messageId: 'missingInTest'});
                        }
                    } else if (init.kind === 'helper') {
                        const paired =
                            destroys.some((d) => d.kind === 'helper' && d.fn === init.fn) ||
                            destroys.some((d) => d.kind === 'helper' && d.name && CLEANUP_NAME.test(d.name));
                        if (!paired) {
                            context.report({node: init.node, messageId: 'missingInHelper'});
                        }
                    } else {
                        context.report({node: init.node, messageId: 'initOutsideTest'});
                    }
                }
            },
        };
    },
};
