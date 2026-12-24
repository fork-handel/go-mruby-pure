// Shared helpers for the app-store2 eslint plugin: the package root (found from
// this file, so a rule scoped to `queries/…` still matches when linted from
// inside the package), sibling-source parsing, and Deno.test shape detection.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

import tseslint from 'typescript-eslint';

export const PACKAGE_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

export const filenameOf = (context) => {
    const raw = String(context.filename ?? context.getFilename()).replaceAll('\\', '/');
    const root = String(PACKAGE_ROOT).replaceAll('\\', '/').replace(/\/+$/, '');
    return raw.startsWith(`${root}/`) ? raw.slice(root.length + 1) : raw;
};

export function stringValue(node) {
    if (node?.type === 'Literal' && typeof node.value === 'string') {
        return node.value;
    }
    if (node?.type === 'TemplateLiteral' && node.expressions.length === 0) {
        return node.quasis[0]?.value.cooked ?? null;
    }
    return null;
}

/** Invoke `fn` for every AST node in the subtree rooted at `node`. */
export function walk(node, fn) {
    if (!node || typeof node !== 'object') return;
    if (Array.isArray(node)) {
        for (const child of node) walk(child, fn);
        return;
    }
    if (typeof node.type === 'string') fn(node);
    for (const [key, value] of Object.entries(node)) {
        if (key === 'parent') continue;
        if (value && typeof value === 'object') walk(value, fn);
    }
}

function unwrap(node) {
    let current = node;
    while (
        current?.type === 'TSAsExpression' ||
        current?.type === 'TSSatisfiesExpression' ||
        current?.type === 'TSNonNullExpression'
    ) {
        current = current.expression;
    }
    return current;
}

const isFunctionValue = (node) => node?.type === 'ArrowFunctionExpression' || node?.type === 'FunctionExpression';

/** Exported functions of a module AST, in declaration order, with per-fn flags. */
export function exportedFunctions(ast) {
    const locals = new Map();
    const note = (name, body) => {
        if (!name || !body || locals.has(name)) return;
        let usesDatabase = false;
        let hasCatch = false;
        walk(body, (child) => {
            if (child.type === 'CatchClause') hasCatch = true;
            if (
                child.type === 'MemberExpression' &&
                child.object?.type === 'Identifier' &&
                child.object.name === 'DatabaseManager'
            ) {
                usesDatabase = true;
            }
        });
        locals.set(name, {usesDatabase, hasCatch});
    };
    for (const stmt of ast.body) {
        const decl =
            stmt.type === 'ExportNamedDeclaration' || stmt.type === 'ExportDefaultDeclaration'
                ? stmt.declaration
                : stmt;
        if (decl?.type === 'FunctionDeclaration') note(decl.id?.name, decl.body);
        if (decl?.type === 'VariableDeclaration') {
            for (const declarator of decl.declarations) {
                if (declarator.id.type === 'Identifier') {
                    note(declarator.id.name, unwrap(declarator.init)?.body);
                }
            }
        }
    }

    const names = [];
    const add = (name) => {
        if (name && !names.includes(name)) names.push(name);
    };
    for (const stmt of ast.body) {
        if (stmt.type === 'ExportNamedDeclaration') {
            const decl = stmt.declaration;
            if (decl?.type === 'FunctionDeclaration') add(decl.id?.name);
            if (decl?.type === 'VariableDeclaration') {
                for (const declarator of decl.declarations) {
                    if (declarator.id.type === 'Identifier' && isFunctionValue(unwrap(declarator.init))) {
                        add(declarator.id.name);
                    }
                }
            }
            for (const specifier of stmt.specifiers ?? []) {
                if (specifier.local?.name && locals.has(specifier.local.name)) {
                    add(specifier.exported?.name ?? specifier.local.name);
                }
            }
        }
        if (stmt.type === 'ExportDefaultDeclaration') {
            if (stmt.declaration?.type === 'FunctionDeclaration') {
                add(stmt.declaration.id?.name);
            }
            if (stmt.declaration?.type === 'Identifier' && locals.has(stmt.declaration.name)) {
                add(stmt.declaration.name);
            }
        }
    }
    return {names, fnBodies: locals};
}

const siblingCache = new Map();

/** Exported functions (with DatabaseManager/catch flags) of the source module a test file belongs to. */
export function siblingModule(testFilename) {
    const logical = path.basename(testFilename).replace(/\.(test|spec)\.[cm]?[jt]sx?$/, '');
    const dir = path.dirname(testFilename);
    const sourcePath = ['ts', 'tsx', 'js', 'jsx']
        .map((ext) => path.join(dir, `${logical}.${ext}`))
        .find((candidate) => fs.existsSync(candidate));
    if (!sourcePath) return null;
    if (!siblingCache.has(sourcePath)) {
        const code = fs.readFileSync(sourcePath, 'utf8');
        const {ast} = tseslint.parser.parseForESLint(code, {
            loc: true,
            range: true,
            filePath: sourcePath,
        });
        siblingCache.set(sourcePath, exportedFunctions(ast));
    }
    return siblingCache.get(sourcePath);
}

/** The callback of a call: last function argument, or the `fn` property of an options object (`Deno.test({name, fn})`). */
export function callbackOf(call) {
    const fn = [...call.arguments]
        .reverse()
        .find((arg) => arg?.type === 'ArrowFunctionExpression' || arg?.type === 'FunctionExpression');
    if (fn) return fn;
    for (const arg of call.arguments) {
        if (arg?.type !== 'ObjectExpression') continue;
        const prop = arg.properties.find((p) => p.key?.name === 'fn' || p.key?.value === 'fn');
        if (prop?.value?.type === 'ArrowFunctionExpression' || prop?.value?.type === 'FunctionExpression') {
            return prop.value;
        }
    }
    return null;
}

/** Test name of a `Deno.test("…", fn)` / `Deno.test({name: "…", fn})` call, else null. */
export function denoTestName(node) {
    if (node?.type !== 'CallExpression') return null;
    const callee = node.callee;
    if (callee?.type !== 'MemberExpression' || callee.object?.name !== 'Deno' || callee.property?.name !== 'test') {
        return null;
    }
    const [first] = node.arguments;
    const direct = stringValue(first);
    if (direct !== null) return direct;
    if (first?.type === 'ObjectExpression') {
        const prop = first.properties.find((p) => p.key?.name === 'name' || p.key?.value === 'name');
        return stringValue(prop?.value);
    }
    return null;
}

export const isDenoTestCall = (node) => denoTestName(node) !== null;

/** Sub-step call (`t.step("…", fn)`); the receiver's name is the callback's own parameter. */
export const isStepCall = (node) =>
    node?.type === 'CallExpression' &&
    node.callee?.type === 'MemberExpression' &&
    node.callee.property?.name === 'step';

export const isTestFile = (relative) => /\.(test|spec)\.[cm]?[jt]sx?$/.test(relative);
