#!/usr/bin/env node
import {readdir} from 'node:fs/promises';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {getRoutes} from 'expo-router/build/getRoutes.js';

const ROUTE_FILE = /\.(tsx?|jsx?)$/;
const SKIP = /(\+api|\+middleware|\+(html|native-intent))\./;

async function* walk(dir) {
    for (const entry of await readdir(dir, {withFileTypes: true})) {
        const path = join(dir, entry.name);
        if (entry.isDirectory()) yield* walk(path);
        else yield path;
    }
}

export async function listRoutes() {
    const files = new Map();
    for await (const file of walk('src/app')) {
        if (ROUTE_FILE.test(file) && !SKIP.test(file)) files.set(`./${file.slice('src/app/'.length)}`, file);
    }
    for await (const file of walk('src/extensions')) {
        const match = file.match(/^src\/extensions\/([^/]+)\/routes\/(.+)$/);
        if (match && ROUTE_FILE.test(file)) files.set(`./(logged_in)/(home)/${match[2]}`, file);
    }

    const context = () => ({default: () => null});
    context.keys = () => [...files.keys()];
    context.resolve = (key) => key;
    context.id = 'list-routes';

    const tree = getRoutes(context, {ignoreRequireErrors: true});

    const rows = [];
    function visit(node, base) {
        for (const child of node.children ?? []) {
            const isGroup = /^\(.*\)$/.test(child.route);
            const full = isGroup ? base : [base, child.route].filter(Boolean).join('/');
            if (child.type === 'route') {
                rows.push({
                    route: `/${full.replace(/(^|\/)index$/, '')}`,
                    key: child.contextKey,
                    file: files.get(child.contextKey) ?? null,
                });
            }
            visit(child, full);
        }
    }
    if (tree) visit(tree, '');

    return rows.sort((a, b) => a.route.localeCompare(b.route) || a.key.localeCompare(b.key));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
    const rows = await listRoutes();
    // Rows for a table viewer: first row is the header.
    console.log(JSON.stringify([['route', 'file'], ...rows.map((r) => [r.route, r.file ?? r.key])], null, 2));
}
