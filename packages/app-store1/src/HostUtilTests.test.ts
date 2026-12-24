// Ported from test/HostUtilTests.cpp of Collabora Online.
import {beforeAll, afterAll, describe, it} from 'jsr:@std/testing@^1.0.0/bdd';
import {expect} from 'jsr:@std/expect@^1.0.0';

import {startApp, type App} from './test/opencloud.ts';

let app: App;
beforeAll(async () => {
    app = await startApp();
});
afterAll(() => {
    app.stop();
});

describe('HostUtilTests', {sanitizeOps: false, sanitizeResources: false}, () => {
    it('testParseAlias', () => {
        const parseAlias = app.wopi.hosts.parseAlias;

        expect(parseAlias('test2.local')).toBe('test2\\.local');
        expect(parseAlias('https://test3.local')).toBe('test3\\.local');
        expect(parseAlias('https://test4.local:8080')).toBe('test4\\.local');
        expect(parseAlias('https://test5.local:8080/')).toBe('test5\\.local');
        expect(parseAlias('https://test6.local:8080/path')).toBe('test6\\.local');
        expect(parseAlias('test7.local/path')).toBe('test7\\.local');

        expect(parseAlias('test')).toBe('test'); // invalid hostname, interpret as regex
        expect(parseAlias('test[1-3]')).toBe('test[1-3]');
        expect(parseAlias('test[0-9].local')).toBe('test[0-9].local');
        expect(parseAlias('test[0-9]+.local')).toBe('test[0-9]+.local');
        expect(parseAlias('test[0-9.local')).toBe(''); // invalid regex

        expect(parseAlias('https://aliasname[0-9]{1}:443')).toBe('https://aliasname[0-9]{1}:443');
    });
});
