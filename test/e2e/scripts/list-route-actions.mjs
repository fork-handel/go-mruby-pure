#!/usr/bin/env node
import {relative} from 'node:path';
import {pathToFileURL} from 'node:url';
import ts from 'typescript';
import {listRoutes} from './list-routes.mjs';

const ACTIONS_DIR = 'src/actions/';
const SOURCE_DIRS = ['src/', 'modules/'];

const argv = process.argv.slice(2);
const routeFilter = argv.includes('--route') ? argv[argv.indexOf('--route') + 1] : null;

const cwd = process.cwd();
const options = (() => {
    const config = ts.readConfigFile('tsconfig.json', ts.sys.readFile);
    if (config.error) throw new Error(ts.flattenDiagnosticMessageText(config.error.messageText, '\n'));
    return ts.parseJsonConfigFileContent(config.config, ts.sys, cwd, undefined, 'tsconfig.json').options;
})();

const routes = (await listRoutes()).filter((r) => r.file && !r.key.startsWith('expo-router/'));
const routeFiles = [...new Set(routes.map((r) => r.file))];

const program = ts.createProgram(routeFiles, options);

const languageService = ts.createLanguageService({
    getScriptFileNames: () => program.getRootFileNames(),
    getScriptVersion: () => '0',
    getScriptSnapshot: (fileName) => {
        const content = ts.sys.readFile(fileName);
        return content === undefined ? undefined : ts.ScriptSnapshot.fromString(content);
    },
    getCurrentDirectory: () => cwd,
    getCompilationSettings: () => options,
    getDefaultLibFileName: (o) => ts.getDefaultLibFilePath(o),
    fileExists: ts.sys.fileExists,
    readFile: ts.sys.readFile,
    readDirectory: ts.sys.readDirectory,
    directoryExists: ts.sys.directoryExists,
    getDirectories: ts.sys.getDirectories,
});

const norm = (file) => relative(cwd, file).split('\\').join('/');
const isActions = (file) => norm(file).startsWith(ACTIONS_DIR);
const isSource = (file) => SOURCE_DIRS.some((d) => norm(file).startsWith(d)) && !file.endsWith('.d.ts');

function resolveModule(specifier, containingFile) {
    const resolved = ts.resolveModuleName(specifier, containingFile, options, ts.sys).resolvedModule;
    return resolved?.resolvedFileName ?? null;
}

const parseCache = new Map();
function sourceFile(file) {
    if (!parseCache.has(file)) {
        const text = ts.sys.readFile(file);
        parseCache.set(
            file,
            text === undefined
                ? null
                : ts.createSourceFile(
                      file,
                      text,
                      options.target ?? ts.ScriptTarget.Latest,
                      true,
                      ts.getScriptKindFromFileName(file),
                  ),
        );
    }
    return parseCache.get(file) ?? undefined;
}

/** Is this node inside a construct that may not run? */
function isGated(node) {
    for (let n = node.parent; n; n = n.parent) {
        if (
            ts.isIfStatement(n) ||
            ts.isConditionalExpression(n) ||
            ts.isCaseClause(n) ||
            ts.isSwitchStatement(n) ||
            ts.isForStatement(n) ||
            ts.isForOfStatement(n) ||
            ts.isForInStatement(n) ||
            ts.isWhileStatement(n) ||
            ts.isDoStatement(n) ||
            ts.isCatchClause(n)
        ) {
            return true;
        }
        if (
            ts.isBinaryExpression(n) &&
            [
                ts.SyntaxKind.AmpersandAmpersandToken,
                ts.SyntaxKind.BarBarToken,
                ts.SyntaxKind.QuestionQuestionToken,
            ].includes(n.operatorToken.kind)
        ) {
            return true;
        }
    }
    return false;
}

/** Every value reference to `name` in the file, with whether each is gated. */
const referenceCache = new Map();
function references(sf, name) {
    const cacheKey = `${sf.fileName}:${name}`;
    if (referenceCache.has(cacheKey)) return referenceCache.get(cacheKey);
    const found = [];
    (function visit(node) {
        if (ts.isIdentifier(node) && node.text === name) {
            const parent = node.parent;
            const isImport =
                ts.isImportSpecifier(parent) ||
                ts.isImportClause(parent) ||
                ts.isNamespaceImport(parent) ||
                ts.isExportSpecifier(parent);
            const isPropertyName =
                (ts.isPropertyAccessExpression(parent) && parent.name === node) ||
                (ts.isPropertyAssignment(parent) && parent.name === node) ||
                ts.isJsxAttribute(parent);
            const isType = ts.isTypeReferenceNode(parent) || ts.isTypeQueryNode(parent) || ts.isImportTypeNode(parent);
            if (!isImport && !isPropertyName && !isType) found.push(isGated(node));
        }
        ts.forEachChild(node, visit);
    })(sf);
    referenceCache.set(cacheKey, found);
    return found;
}

/**
 * The imported names of one module specifier, with the position to ask the
 * language service about.
 */
function specifierNames(node) {
    if (ts.isImportDeclaration(node) && node.importClause) {
        const clause = node.importClause;
        if (clause.isTypeOnly) return [];
        const names = [];
        if (clause.name) names.push({name: 'default', local: clause.name.text, pos: clause.name.getStart()});
        const bindings = clause.namedBindings;
        if (bindings && ts.isNamespaceImport(bindings))
            names.push({name: '*', local: bindings.name.text, pos: bindings.name.getStart()});
        if (bindings && ts.isNamedImports(bindings)) {
            for (const el of bindings.elements) {
                if (el.isTypeOnly) continue;
                names.push({name: (el.propertyName ?? el.name).text, local: el.name.text, pos: el.name.getStart()});
            }
        }
        return names;
    }
    if (ts.isExportDeclaration(node)) {
        if (node.isTypeOnly) return [];
        if (!node.exportClause) return [{name: '*', local: '*', pos: node.moduleSpecifier.getStart()}];
        if (ts.isNamedExports(node.exportClause)) {
            return node.exportClause.elements
                .filter((el) => !el.isTypeOnly)
                .map((el) => ({name: (el.propertyName ?? el.name).text, local: el.name.text, pos: el.name.getStart()}));
        }
    }
    return [{name: '*', local: '*', pos: node.getStart()}];
}

/** Module specifier for an import/require/import() node, if it is literal. */
function specifierOf(node) {
    if (
        (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) &&
        node.moduleSpecifier &&
        ts.isStringLiteral(node.moduleSpecifier)
    ) {
        return node.moduleSpecifier.text;
    }
    if (ts.isCallExpression(node) && node.arguments.length === 1 && ts.isStringLiteralLike(node.arguments[0])) {
        const callee = node.expression;
        if (callee.kind === ts.SyntaxKind.ImportKeyword || (ts.isIdentifier(callee) && callee.text === 'require')) {
            return node.arguments[0].text;
        }
    }
    return null;
}

const edgeCache = new Map();

/** All out-edges of a file: imports, re-exports, require() and import(). */
function edgesOf(file) {
    if (edgeCache.has(file)) return edgeCache.get(file);
    const sf = sourceFile(file);
    const edges = [];
    if (sf) {
        (function visit(node) {
            const specifier = specifierOf(node);
            if (specifier) {
                const target = resolveModule(specifier, file);
                const names = specifierNames(node).map((n) => ({...n, file}));
                if (target && names.length) {
                    edges.push({
                        target,
                        gated: !ts.isImportDeclaration(node) && !ts.isExportDeclaration(node) && isGated(node),
                        names,
                    });
                }
            }
            ts.forEachChild(node, visit);
        })(sf);
    }
    edgeCache.set(file, edges);
    return edges;
}

/** Definition kinds that are types, not runtime values. */
const TYPE_ONLY_KINDS = new Set(['type', 'interface', 'type parameter', 'keyword', 'primitive type']);

/** Where an imported name really comes from, following barrels and export *. */
const definitionCache = new Map();
function definitionsOf(file, pos, name, target) {
    const cacheKey = `${file}:${pos}:${name}`;
    if (definitionCache.has(cacheKey)) return definitionCache.get(cacheKey);
    let defs = (languageService.getDefinitionAtPosition(file, pos) ?? [])
        .filter((d) => isActions(d.fileName) && !TYPE_ONLY_KINDS.has(d.kind))
        .map((d) => ({module: norm(d.fileName), name: d.name || name}));
    if (!defs.length) {
        // The language service could not see through this one; fall back to the
        // module the specifier resolved to.
        defs = isActions(target) ? [{module: norm(target), name}] : [];
    }
    definitionCache.set(cacheKey, defs);
    return defs;
}

function collectRoute(routeFile) {
    const actions = new Map(); // "module#name" -> gated
    const visited = new Map(); // file -> gated state already expanded
    const queue = [{file: routeFile, gated: false}];

    while (queue.length) {
        const {file, gated} = queue.shift();
        const earlier = visited.get(file);
        if (earlier !== undefined && (earlier === false || earlier === gated)) continue;
        visited.set(file, gated);

        for (const edge of edgesOf(file)) {
            const edgeGated = gated || edge.gated;
            if (isActions(edge.target)) {
                for (const n of edge.names) {
                    for (const def of definitionsOf(file, n.pos, n.name, edge.target)) {
                        let symbolGated = edgeGated;
                        if (!symbolGated && n.local !== '*') {
                            const refs = references(sourceFile(file), n.local);
                            if (refs.length && refs.every(Boolean)) symbolGated = true;
                        }
                        const key = `${def.module}#${def.name}`;
                        const previous = actions.get(key);
                        actions.set(key, previous === false ? false : symbolGated);
                    }
                }
                continue;
            }
            if (isSource(edge.target)) queue.push({file: edge.target, gated: edgeGated});
        }
    }

    return [...actions.entries()]
        .map(([key, gated]) => {
            const [module, name] = key.split('#');
            return {module, name, gated};
        })
        .sort((a, b) => a.module.localeCompare(b.module) || a.name.localeCompare(b.name));
}

export async function routeActions(filter = null) {
    const report = [];
    for (const route of routes) {
        if (filter && !route.route.includes(filter)) continue;
        report.push({route: route.route, file: route.file, actions: collectRoute(route.file)});
    }
    return report;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
    console.log(JSON.stringify(await routeActions(routeFilter), null, 2));
}
