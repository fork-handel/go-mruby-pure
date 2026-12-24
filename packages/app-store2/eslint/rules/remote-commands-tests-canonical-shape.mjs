import path from 'node:path';

import {callbackOf, denoTestName, filenameOf, isTestFile, siblingModule, walk} from './_shared.mjs';

// Remote command tests follow the root app's canonical shape
// (packages/core/commands/remote/*.test.ts), translated to Deno.test:
//
//     const mockApi = { <method>: async () => { throw … }, … };   // module scope, shared
//
//     NetworkManager.setClient(dbKey, mockApi);   // module scope, wired once
//
//     Deno.test("fetchTask", async () => {
//         mockApi.<method> = async () => ({ … });   // configure the shared mock
//         const { database } = await DatabaseManager.initDatabase(dbKey);
//         const result = await fetchTask(dbKey, …);
//         assertEquals(result, { … });
//     });
//
// Commands resolve their client from NetworkManager and their operator from
// DatabaseManager — tests wire the shared mockApi in once at module scope
// (the root pattern's `NetworkManager.getClient = () => mockClient` in
// beforeAll) instead of passing a client in. One flat top-level Deno.test
// per exported command, each configuring the shared mockApi; a command that
// catches needs an error-path test. The real DatabaseManager is used
// (initDatabase must appear) — never a stubbed manager, and mockApi is
// never rebuilt per test.
function analyzeTest(callback) {
    const found = {
        usesMockApi: false,
        configuresMockApi: false,
        errorWiring: false,
        perTestLiteral: false,
    };
    walk(callback, (node) => {
        if (node.type === 'VariableDeclarator' && node.id?.name === 'mockApi') {
            found.perTestLiteral = true;
        }
        if (node.type === 'Identifier' && node.name === 'mockApi') {
            found.usesMockApi = true;
        }
        if (
            node.type === 'AssignmentExpression' &&
            node.left?.type === 'MemberExpression' &&
            node.left.object?.name === 'mockApi'
        ) {
            found.configuresMockApi = true;
            walk(node.right, (child) => {
                if (child.type === 'ThrowStatement') found.errorWiring = true;
            });
        }
        if (
            node.type === 'CallExpression' &&
            node.callee?.type === 'Identifier' &&
            (node.callee.name === 'assertRejects' || node.callee.name === 'assertRejectsAsync')
        ) {
            found.errorWiring = true;
        }
    });
    return found;
}

export default {
    meta: {
        type: 'suggestion',
        docs: {
            description:
                "remote command tests (Deno.test): shared module-scope mockApi wired via NetworkManager.setClient at module scope and configured per test, flat Deno.test('<fn>') per exported command, real DatabaseManager.initDatabase, error-path test when the command catches",
        },
        schema: [],
        messages: {
            missingFunctionTest:
                "{{fn}} is exported by {{logical}} but has no flat top-level Deno.test('{{fn}}'). One Deno.test per remote command, at top level.",
            missingMockApiSetup:
                "Deno.test('{{fn}}') has no test configuring the shared mockApi (mockApi.<method> = …). Commands resolve the client from NetworkManager, so tests configure the wired mock instead of passing one in.",
            missingErrorTest:
                "Deno.test('{{fn}}') has no error-path test (a mockApi method that throws → result {error}). {{fn}} catches errors, so the failure path is part of its contract.",
            missingMockApi:
                'Expected a module-scope `const mockApi = {…}` shared across tests: the fake Vikunja client wired into NetworkManager below.',
            missingClientAssignment:
                "Expected a module-scope `NetworkManager.setClient(dbKey, mockApi)` (or `NetworkManager.getClient = () => mockApi`) wiring the shared mockApi in once, as the root pattern's beforeAll assignment does.",
            forbiddenPerTestMockApi:
                'Do not declare a per-test `const mockApi = {…}`: configure the shared module-scope mockApi instead (mockApi.<method> = async () => (…)).',
            missingDbInit:
                'Expected DatabaseManager.initDatabase(…) somewhere in the suite: remote commands run against the real (SQLite) database via the manager, not a stubbed one.',
        },
    },

    create(context) {
        const filename = String(context.filename ?? context.getFilename());
        const relative = filenameOf(context);
        if (!relative.startsWith('commands/remote/') || !isTestFile(relative)) {
            return {};
        }

        const sibling = siblingModule(filename);
        if (!sibling?.names.length) return {};
        const logical = `${path.basename(filename).replace(/\.(test|spec)\.[cm]?[jt]sx?$/, '')}.ts`;

        const tests = new Map();
        let hasModuleMockApi = false;
        let hasDbInit = false;
        let hasClientAssignment = false;

        const atModuleScope = (node) =>
            !context.sourceCode
                .getAncestors(node)
                .some(
                    (a) =>
                        a.type === 'ArrowFunctionExpression' ||
                        a.type === 'FunctionExpression' ||
                        a.type === 'FunctionDeclaration',
                );

        return {
            VariableDeclarator(node) {
                if (node.id?.name !== 'mockApi' || node.init?.type !== 'ObjectExpression') return;
                const ancestors = context.sourceCode.getAncestors(node);
                if (ancestors.some((a) => a.type === 'ArrowFunctionExpression' || a.type === 'FunctionExpression'))
                    return;
                hasModuleMockApi = true;
            },

            CallExpression(node) {
                if (
                    node.callee?.type === 'MemberExpression' &&
                    node.callee.object?.name === 'DatabaseManager' &&
                    node.callee.property?.name === 'initDatabase'
                ) {
                    hasDbInit = true;
                }
                if (
                    atModuleScope(node) &&
                    node.callee?.type === 'MemberExpression' &&
                    node.callee.object?.name === 'NetworkManager' &&
                    node.callee.property?.name === 'setClient' &&
                    node.arguments.some((arg) => arg?.type === 'Identifier' && arg.name === 'mockApi')
                ) {
                    hasClientAssignment = true;
                }

                const name = denoTestName(node);
                if (name === null) return;
                const callback = callbackOf(node);
                if (!callback) return;
                const analyzed = analyzeTest(callback);
                if (analyzed.perTestLiteral) {
                    context.report({node, messageId: 'forbiddenPerTestMockApi'});
                }
                if (!tests.has(name)) tests.set(name, {node, entries: []});
                tests.get(name).entries.push({name, ...analyzed});
            },

            AssignmentExpression(node) {
                if (!atModuleScope(node)) return;
                const left = node.left;
                if (
                    left?.type === 'MemberExpression' &&
                    left.object?.name === 'NetworkManager' &&
                    left.property?.name === 'getClient' &&
                    node.right?.type === 'ArrowFunctionExpression' &&
                    (node.right.body?.name === 'mockApi' ||
                        (node.right.body?.type === 'Identifier' && node.right.body.name === 'mockApi'))
                ) {
                    hasClientAssignment = true;
                }
            },

            'Program:exit'(node) {
                if (!hasModuleMockApi) {
                    context.report({node, messageId: 'missingMockApi'});
                }
                if (!hasClientAssignment) {
                    context.report({node, messageId: 'missingClientAssignment'});
                }
                if (!hasDbInit) {
                    context.report({node, messageId: 'missingDbInit'});
                }
                for (const fn of sibling.names) {
                    const record = tests.get(fn);
                    if (!record) {
                        context.report({
                            node,
                            messageId: 'missingFunctionTest',
                            data: {fn, logical},
                        });
                        continue;
                    }
                    const flags = sibling.fnBodies.get(fn) ?? {hasCatch: false};
                    const wired = record.entries.some((t) => t.configuresMockApi);
                    if (!wired) {
                        context.report({
                            node: record.node,
                            messageId: 'missingMockApiSetup',
                            data: {fn},
                        });
                    }
                    if (
                        flags.hasCatch &&
                        !record.entries.some((t) => t.errorWiring || t.name.toLowerCase().includes('error'))
                    ) {
                        context.report({
                            node: record.node,
                            messageId: 'missingErrorTest',
                            data: {fn},
                        });
                    }
                }
            },
        };
    },
};
