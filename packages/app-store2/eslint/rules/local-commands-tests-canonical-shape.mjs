import fs from 'node:fs';
import path from 'node:path';

import {callbackOf, denoTestName, exportedFunctions, filenameOf, isTestFile, siblingModule, walk} from './_shared.mjs';

// Local command tests follow the root app's canonical shape
// (packages/core/commands/local/*.test.ts), translated to Deno.test:
//
//     Deno.test("moveTaskLocally", async () => {
//         await t.step("should handle not found database", async () => { … });
//         await t.step("should move the task successfully", async () => { … });
//         await t.step("should handle errors", async () => { … });
//     });
//
// (A flat Deno.test per case named "<fn> should …" is equally accepted.)
// The database is REAL: DatabaseManager.initDatabase in the suite, seeded via
// operator.handle* — stubbing the manager is the deviation this rule catches.
// A fn needs the trio only when it touches DatabaseManager or catches.
function testHasErrorWiring(callback) {
    let found = false;
    walk(callback, (node) => {
        if (found) return;
        if (node.type === 'ThrowStatement') found = true;
        if (
            node.type === 'CallExpression' &&
            node.callee?.type === 'Identifier' &&
            (node.callee.name === 'assertRejects' || node.callee.name === 'assertRejectsAsync')
        ) {
            found = true;
        }
    });
    return found;
}

export default {
    meta: {
        type: 'suggestion',
        docs: {
            description:
                "local command tests (Deno.test): real DatabaseManager.initDatabase, flat Deno.test('<fn>') per command with not-found-database / successfully / error cases; never stub the database manager",
        },
        schema: [],
        messages: {
            missingTest:
                '{{logical}} exports {{methods}} but has no {{test}}. Local commands are tested against a real database (DatabaseManager.initDatabase + operator.handle* seeding).',
            forbiddenDatabaseManagerStub:
                'Do not stub DatabaseManager in a local command test: use the real manager with a real SQLite database (DatabaseManager.initDatabase), seeded via operator.handle*.',
            missingDbInit:
                'Expected DatabaseManager.initDatabase(…) somewhere in the suite — the real database, not a stubbed manager.',
            missingFunctionTest:
                "{{fn}} is exported by {{logical}} but has no flat top-level Deno.test('{{fn}}'). One Deno.test per local command, at top level.",
            missingNotFoundDbTest:
                "Tests for '{{fn}}' have no 'not found database' case (call {{fn}} with an uninitialised dbKey and expect {error}). Every local command covers the invalid-dbKey path.",
            missingSuccessTest:
                "Tests for '{{fn}}' have no success case ('should … successfully' / base case) against seeded real-DB records.",
            missingErrorTest:
                "Tests for '{{fn}}' have no error-path case (make the DB write reject/throw and expect {error}). {{fn}} catches errors, so the failure path is part of its contract.",
        },
    },

    create(context) {
        const filename = String(context.filename ?? context.getFilename());
        const relative = filenameOf(context);
        if (!relative.startsWith('commands/local/')) return {};

        const logical = path
            .basename(relative)
            .replace(/\.(test|spec)\.[cm]?[jt]sx?$/, '')
            .replace(/\.[cm]?[jt]sx?$/, '');
        const dir = path.dirname(filename);

        if (!isTestFile(relative)) {
            const {names, fnBodies} = exportedFunctions(context.sourceCode.ast);
            const required = names.filter((name) => {
                const info = fnBodies.get(name);
                return info?.usesDatabase || info?.hasCatch;
            });
            return {
                Program(node) {
                    if (!required.length) return;
                    let hasTest;
                    try {
                        hasTest = fs
                            .readdirSync(dir)
                            .some((entry) => new RegExp(`^${logical}\\.(test|spec)\\.`).test(entry));
                    } catch {
                        hasTest = false;
                    }
                    if (!hasTest) {
                        context.report({
                            node,
                            messageId: 'missingTest',
                            data: {
                                logical: `${logical}.ts`,
                                test: `${logical}.test.ts`,
                                methods: required.join(', '),
                            },
                        });
                    }
                },
            };
        }

        const sibling = siblingModule(filename);
        if (!sibling?.names.length) return {};
        const required = sibling.names
            .map((name) => [name, sibling.fnBodies.get(name) ?? {usesDatabase: false, hasCatch: false}])
            .filter(([, info]) => info.usesDatabase || info.hasCatch);
        if (!required.length) return {};

        const casesByFn = new Map();
        let hasDbInit = false;

        const recordCase = (fn, name, errorWiring) => {
            if (!casesByFn.has(fn)) casesByFn.set(fn, []);
            casesByFn.get(fn).push({name: name.toLowerCase(), errorWiring});
        };

        return {
            CallExpression(node) {
                if (
                    node.callee?.type === 'MemberExpression' &&
                    node.callee.object?.name === 'DatabaseManager' &&
                    (node.callee.property?.name === 'initDatabase' || node.callee.property?.name === 'init')
                ) {
                    hasDbInit = true;
                }
                const name = denoTestName(node);
                if (name !== null) {
                    const callback = callbackOf(node);
                    const errorWiring = callback ? testHasErrorWiring(callback) : false;
                    // Flat "<fn>" test (cases are its steps) or flat "<fn> should …" case.
                    const fn = required.map(([n]) => n).find((n) => name === n || name.startsWith(`${n} `));
                    if (fn) recordCase(fn, name, errorWiring);
                    if (callback) {
                        walk(callback, (child) => {
                            if (
                                child.type === 'CallExpression' &&
                                child.callee?.type === 'MemberExpression' &&
                                child.callee.property?.name === 'step'
                            ) {
                                const stepName = child.arguments[0]?.value;
                                if (typeof stepName === 'string' && fn) {
                                    recordCase(fn, stepName, testHasErrorWiring(callbackOf(child) ?? child));
                                }
                            }
                        });
                    }
                }
            },

            AssignmentExpression(node) {
                if (node.left?.type === 'MemberExpression' && node.left.object?.name === 'DatabaseManager') {
                    context.report({node, messageId: 'forbiddenDatabaseManagerStub'});
                }
            },

            'Program:exit'(node) {
                if (!hasDbInit) {
                    context.report({node, messageId: 'missingDbInit'});
                }
                for (const [fn, info] of required) {
                    const cases = casesByFn.get(fn);
                    if (!cases?.length) {
                        context.report({
                            node,
                            messageId: 'missingFunctionTest',
                            data: {fn, logical: `${logical}.ts`},
                        });
                        continue;
                    }
                    const names = cases.map((c) => c.name);
                    if (!names.some((n) => n.includes('not found database'))) {
                        context.report({
                            node,
                            messageId: 'missingNotFoundDbTest',
                            data: {fn},
                        });
                    }
                    if (!names.some((n) => n.includes('successfully') || n.includes('base case'))) {
                        context.report({
                            node,
                            messageId: 'missingSuccessTest',
                            data: {fn},
                        });
                    }
                    if (info.hasCatch && !cases.some((c) => c.errorWiring || c.name.includes('error'))) {
                        context.report({
                            node,
                            messageId: 'missingErrorTest',
                            data: {fn},
                        });
                    }
                }
            },
        };
    },
};
