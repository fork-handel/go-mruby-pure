import {deepEqual} from 'node:assert/strict';
import path from 'node:path';

import {Linter} from 'npm:eslint';

import {PACKAGE_ROOT} from './_shared.mjs';
import rule from './vikunja-http-single-source.mjs';

const linter = new Linter();
const config = [
    {
        files: ['**/*.ts'],
        plugins: {appstore2: {rules: {'vikunja-http-single-source': rule}}},
        rules: {'appstore2/vikunja-http-single-source': 'error'},
    },
];

function messages(file, code) {
    return linter
        .verify(code, config, {
            filename: path.join(PACKAGE_ROOT, file),
        })
        .map((message) => message.messageId);
}

Deno.test('Vikunja HTTP single source rule', async (t) => {
    const callback = "fetch(`${VIKUNJA_URL}/api/v2/auth/openid/${VIKUNJA_PROVIDER}/callback`, { method: 'POST' })";

    await t.step('allows only the server OpenID callback handshake', () => {
        deepEqual(messages('src/middleware.ts', callback), []);
    });

    await t.step('rejects the same endpoint from another module', () => {
        deepEqual(messages('commands/remote/task.ts', callback), ['directVikunjaFetch']);
    });

    await t.step('rejects other Vikunja endpoints in middleware', () => {
        deepEqual(messages('src/middleware.ts', "fetch(`${VIKUNJA_URL}/api/v2/tasks`, { method: 'GET' })"), [
            'directVikunjaFetch',
        ]);
    });

    await t.step('rejects a GET request to the callback endpoint', () => {
        deepEqual(messages('src/middleware.ts', callback.replace('POST', 'GET')), ['directVikunjaFetch']);
    });
});
