import fs from 'node:fs';
import path from 'node:path';

import {
    denoTestName,
    exportedFunctions,
    filenameOf,
    isStepCall,
    isTestFile,
    siblingModule,
    stringValue,
} from './_shared.mjs';

// Every queries module has a test shaped like the root app's drive.test.ts,
// translated to Deno.test sub-steps:
//
//     Deno.test("Task Queries", async (t) => {
//         await t.step("getTaskById", async (t) => {
//             await t.step("should …", async () => { … });
//         });
//         await t.step("observeTask", async (t) => { … });
//     });
//
// One top-level Deno.test named after the module (task.ts -> "Task Queries",
// project_view.ts -> "Project View Queries"), then one direct t.step per
// exported function, each holding its own sub-steps. Flat Deno.test cases,
// grouped steps, and empty stub steps all fail. Types-only modules export no
// functions and are skipped, as are scenario suites with no sibling source.
const PLATFORM_SUFFIX = /\.(web|native|ios|android)$/;

const escapeRegExp = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** `drive` -> `Drive`, `project_view` -> `Project View`, `useFileSource` -> `Use File Source`. */
function queryNameFor(logical) {
    const words = logical
        .replace(/[_-]+/g, ' ')
        .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
        .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
        .split(/\s+/)
        .filter(Boolean)
        .map((word) => word[0].toUpperCase() + word.slice(1));
    return `${words.join(' ')} Queries`;
}

function logicalModuleName(filename) {
    return path.posix
        .basename(filename)
        .replace(/\.[cm]?[jt]sx?$/, '')
        .replace(/\.(test|spec)$/, '')
        .replace(PLATFORM_SUFFIX, '');
}

export default {
    meta: {
        type: 'suggestion',
        docs: {
            description:
                "queries modules have a test structured as Deno.test('<Query> Queries', t => t.step('<method>', t => t.step('should …')))",
        },
        schema: [],
        messages: {
            missingTest:
                "{{logical}}.ts exports {{methods}} but has no test. Add {{test}} with Deno.test('{{expected}}', ...) holding one t.step per exported function.",
            missingTopLevel:
                "Expected a top-level Deno.test('{{expected}}', ...) in the test for {{logical}}, with one direct t.step per exported function. Found: {{found}}.",
            unexpectedTopLevel:
                "Deno.test('{{name}}') sits outside Deno.test('{{expected}}'). Move its method steps under the top-level test.",
            missingMethodStep:
                "Deno.test('{{expected}}') has no t.step('{{method}}'). {{method}} is exported by {{logical}} and needs its own direct step.",
            emptyMethodStep:
                "t.step('{{method}}') contains no sub-step. A method step is a guide stub only until it holds a case.",
        },
    },

    create(context) {
        const filename = String(context.filename ?? context.getFilename());
        const relative = filenameOf(context);
        if (!relative.startsWith('queries/')) return {};

        const logical = logicalModuleName(relative);

        if (!isTestFile(relative)) {
            const dirEntries = new Map();
            return {
                Program(node) {
                    const {names: methods} = exportedFunctions(node);
                    if (!methods.length) return;
                    const dir = path.dirname(filename);
                    if (!dirEntries.has(dir)) {
                        try {
                            dirEntries.set(dir, fs.readdirSync(dir));
                        } catch {
                            dirEntries.set(dir, []);
                        }
                    }
                    const testPattern = new RegExp(`^${escapeRegExp(logical)}(\\.[^.]+)?\\.(test|spec)\\.[^.]+$`);
                    if (!dirEntries.get(dir).some((entry) => testPattern.test(entry))) {
                        context.report({
                            node,
                            messageId: 'missingTest',
                            data: {
                                logical,
                                test: `${logical}.test.ts`,
                                expected: queryNameFor(logical),
                                methods: methods.join(', '),
                            },
                        });
                    }
                },
            };
        }

        const sibling = siblingModule(filename);
        if (!sibling?.names.length) return {};
        const methods = sibling.names;
        const expected = queryNameFor(logical);
        const stack = [];
        const tops = [];

        return {
            CallExpression(node) {
                const testName = denoTestName(node);
                if (testName !== null) {
                    const record = {
                        name: testName,
                        node,
                        hasCase: false,
                        children: new Map(),
                        kind: 'test',
                    };
                    if (stack.length === 0) tops.push(record);
                    stack.push(record);
                    return;
                }
                if (isStepCall(node)) {
                    const name = stringValue(node.arguments[0]);
                    const parent = stack[stack.length - 1];
                    let record;
                    if (parent?.kind === 'test' && name !== null && parent.children.has(name)) {
                        record = parent.children.get(name);
                    } else {
                        record = {
                            name,
                            node,
                            hasCase: false,
                            children: new Map(),
                            kind: 'step',
                        };
                        if (parent?.kind === 'test') {
                            if (name !== null) parent.children.set(name, record);
                        } else if (parent?.kind === 'step') {
                            parent.hasCase = true;
                        }
                    }
                    stack.push(record);
                    return;
                }
            },

            'CallExpression:exit'(node) {
                if (denoTestName(node) !== null || isStepCall(node)) stack.pop();
            },

            'Program:exit'(node) {
                const top = tops.find((record) => record.name === expected);
                if (!top) {
                    context.report({
                        node,
                        messageId: 'missingTopLevel',
                        data: {
                            logical: `${logical}.ts`,
                            expected,
                            found: tops.length
                                ? tops.map((record) => `'${record.name}'`).join(', ')
                                : 'no top-level Deno.test',
                        },
                    });
                    return;
                }
                for (const record of tops) {
                    if (record === top) continue;
                    context.report({
                        node: record.node,
                        messageId: 'unexpectedTopLevel',
                        data: {name: record.name, expected},
                    });
                }
                for (const method of methods) {
                    const child = top.children.get(method);
                    if (!child) {
                        context.report({
                            node: top.node,
                            messageId: 'missingMethodStep',
                            data: {method, expected, logical: `${logical}.ts`},
                        });
                    } else if (!child.hasCase) {
                        context.report({
                            node: child.node,
                            messageId: 'emptyMethodStep',
                            data: {method},
                        });
                    }
                }
            },
        };
    },
};
