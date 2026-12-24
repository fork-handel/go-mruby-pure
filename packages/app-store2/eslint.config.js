import js from 'npm:@eslint/js';
import globals from 'npm:globals';
import tseslint from 'typescript-eslint';

import plugin from './eslint/rules/index.mjs';

export default [
    {
        ignores: ['node_modules/**', 'dist/**', '.expo/**', 'patches/**'],
    },
    // The JS recommended set, scoped to plain JS config files (this file,
    // eslint/rules/*.mjs, metro.config.js). TypeScript sources get the parser
    // only, like the root app's config: base rules false-positive on types there.
    {
        ...js.configs.recommended,
        files: ['**/*.{js,mjs}'],
    },
    {
        files: ['**/*.{ts,tsx,js,mjs}'],
        languageOptions: {
            parser: tseslint.parser,
            parserOptions: {ecmaFeatures: {jsx: true}, sourceType: 'module'},
            globals: {...globals.node, Deno: 'readonly'},
        },
        plugins: {appstore2: plugin},
    },
    // Format of the queries/commands themselves (root `coreRules`, adapted):
    // queries are read-only, WatermelonDB's builder stays in the query layer,
    // catches log at the command boundary, fetchOnly stays inside remote
    // commands, and Vikunja HTTP has the one client doorway. Each rule
    // self-scopes by path.
    {
        files: ['**/*.{ts,tsx}'],
        rules: {
            'appstore2/queries-are-read-only': 'error',
            'appstore2/observe-single-unwraps': 'error',
            'appstore2/no-logging-in-queries-rest': 'error',
            'appstore2/no-watermelondb-outside-queries': 'error',
            'appstore2/actions-catch-logs-errors': 'error',
            'appstore2/no-fetchonly-outside-remote-actions': 'error',
            'appstore2/vikunja-http-single-source': 'error',
            'appstore2/ui-uses-actions': 'error',
        },
    },
    // Test format for queries and commands, in the root app's canonical shapes
    // translated to Deno.test (see eslint/rules/*.mjs). The rules self-scope by
    // path and report missing sibling tests on the source modules themselves.
    {
        files: ['queries/**/*.ts', 'commands/**/*.ts'],
        rules: {
            'appstore2/queries-have-structured-tests': 'error',
            'appstore2/remote-commands-tests-canonical-shape': 'error',
            'appstore2/local-commands-tests-canonical-shape': 'error',
            'appstore2/database-tests-lifecycle': 'error',
        },
    },
];
