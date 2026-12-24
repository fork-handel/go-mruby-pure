// Ported from test/UnitWOPI*.cpp of Collabora Online, against the real WOPI host of the stack (OpenCloud's collaboration
// service, see test/opencloud.ts). What a Kit does (key input, modifying the document) is the `save` operation: the client
// sends the content it holds. Tests that need a host that misbehaves on request (503 on LOCK, 500 on PutFile, redirects,
// FileUrl, a dropped connection) cannot be made to happen with OpenCloud, and are listed as not ported at the end.
import {afterEach, beforeEach, describe, it} from 'jsr:@std/testing@^1.0.0/bdd';
import {expect} from 'jsr:@std/expect@^1.0.0';

import {DavFile, startApp, type App} from './test/opencloud.ts';

const opts = {sanitizeOps: false, sanitizeResources: false};
let app: App;
let file: DavFile;
const files: DavFile[] = [];
const setup = (env: Record<string, string> = {}, name?: string) => {
    beforeEach(async () => {
        app = await startApp(env);
        file = await DavFile.create('Hello, world', name);
        files.push(file);
    });
    afterEach(async () => {
        app.stop();
        for (const f of files.splice(0)) await f.remove();
    });
};
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

describe('UnitWopiLock', opts, () => {
    setup();
    it('testLock', async () => {
        const editor = await app.open(await file.launch());
        expect(editor.s).not.toBe('');
        // Lock before the download: only an editing session locks.
        expect(await file.locked()).toBe(true);
        const viewer = await app.open(await file.launch('read'));
        expect(viewer.s).not.toBe('');
        // The editor goes away: Unlock, with the token of the Lock.
        expect((await app.op('close', {s: editor.s})).json.ok).toBe(true);
        expect(await file.locked()).toBe(false);
    });
});

describe('UnitWopiLockReadOnly', opts, () => {
    setup();
    it('testLockReadOnly', async () => {
        const r = await app.open(await file.launch('read'));
        expect(r.s).not.toBe('');
        expect(await file.locked()).toBe(false);
        await app.op('close', {s: r.s});
        expect(await file.locked()).toBe(false);
    });
});

describe('UnitWopiLockIdle', opts, () => {
    setup({WOPI_LOCKING_REFRESH: '1'});
    it('testLockRefreshes', async () => {
        const r = await app.open(await file.launch());
        await sleep(2600);
        // The lock is refreshed with the same token, by the server, while the document is open.
        expect(await file.locked()).toBe(true);
        expect((await app.op('save', {s: r.s, content: 'still ours'})).json.ok).toBe(true);
        await app.op('close', {s: r.s});
        expect(await file.locked()).toBe(false);
    });
});

describe('UnitWOPI', opts, () => {
    setup();
    it('testHeaders', async () => {
        const r = await app.open(await file.launch());
        const first = await app.op('save', {s: r.s, content: 'a', modifiedByUser: false, autosave: false});
        expect(first.json.ok).toBe(true);
        const second = await app.op('save', {s: r.s, content: 'ab', modifiedByUser: true, autosave: true, extendedData: 'CustomFlag=Custom Value;AnotherFlag=AnotherValue'});
        expect(second.json.ok).toBe(true);
        expect(await file.content()).toBe('ab');
    });
});

describe('UnitWOPILoadEncoded', opts, () => {
    setup({}, `he%llo-${Date.now()}.txt`);
    it('testLoadEncoded', async () => {
        const r = await app.open(await file.launch());
        expect(r.s).not.toBe('');
        expect(JSON.stringify((await app.view(r.s)).json)).toContain('he%llo-');
        expect((await app.op('save', {s: r.s, content: 'saved'})).json.ok).toBe(true);
        expect(await file.content()).toBe('saved');
    });
});

describe('UnitReadOnly', opts, () => {
    setup();
    it('testReadOnly', async () => {
        const r = await app.open(await file.launch('read'));
        const res = await app.op('save', {s: r.s, content: 'never'});
        expect(res.json.ok).toBe(false);
        expect(await file.content()).toBe('Hello, world');
    });
});

describe('UnitWOPISaveAs', opts, () => {
    setup();
    it('testSaveAs', async () => {
        const r = await app.open(await file.launch());
        const target = `saveas-${Date.now()}.txt`;
        const res = await app.op('saveas', {s: r.s, content: 'a much longer content than hello', filename: `/${target}`});
        expect(res.json.ok).toBe(true);
        const copy = new DavFile(res.json.Name);
        files.push(copy);
        expect(await copy.content()).toBe('a much longer content than hello');
        // The document itself is untouched.
        expect(await file.content()).toBe('Hello, world');
    });
});

describe('UnitWOPIRenameFile', opts, () => {
    setup();
    it('testRenameFile', async () => {
        const r = await app.open(await file.launch());
        const res = await app.op('rename', {s: r.s, filename: 'Ḽơᶉëᶆ ȋṕšᶙṁ ḍỡḽǭᵳ ʂǐť'});
        expect(res.json.ok).toBe(true);
        const renamed = new DavFile(`${res.json.Name}.txt`);
        files.push(renamed);
        expect(await renamed.exists()).toBe(true);
        expect(await file.exists()).toBe(false);
    });
});

describe('UnitWOPITokenRefresh', opts, () => {
    setup({WOPI_TOKEN_REFRESH_TIMEOUT_SECS: '1'});
    // The host refuses a token it does not know (401): a token that expired is that, for the host.
    it('testTokenRefreshOnSave', async () => {
        const launched = await file.launch();
        const r = await app.open(launched);
        expect((await app.op('token', {s: r.s, token: 'expired-token', ttl: '0'})).json.ok).toBe(true);
        const res = await app.op('save', {s: r.s, content: 'a'});
        expect(res.json.kind).toBe('tokenexpired');
        // The host gives a fresh token: the upload that waited for it is retried.
        const reset = await app.op('token', {s: r.s, token: launched.form.access_token, ttl: '0'});
        expect(reset.json.retry).toBe(true);
        expect((await app.op('save', {s: r.s, content: 'a'})).json.ok).toBe(true);
        expect(await file.content()).toBe('a');
    });
    it('testTokenRefreshTimeout', async () => {
        const r = await app.open(await file.launch());
        await app.op('token', {s: r.s, token: 'expired-token', ttl: '0'});
        expect((await app.op('save', {s: r.s, content: 'a'})).json.kind).toBe('tokenexpired');
        // The host never answers: after the (real) timeout the session lost its token, and nothing is uploaded.
        await sleep(1300);
        expect((await app.op('save', {s: r.s, content: 'a'})).json.kind).toBe('saveunauthorized');
        expect(await file.content()).toBe('Hello, world');
    });
    it('testTokenRefreshCap', async () => {
        const r = await app.open(await file.launch());
        const kinds: string[] = [];
        for (let i = 0; i < 4; i++) {
            await app.op('token', {s: r.s, token: `expired-${i}`, ttl: '0'});
            kinds.push((await app.op('save', {s: r.s, content: 'a'})).json.kind);
        }
        expect(kinds).toEqual(['tokenexpired', 'tokenexpired', 'tokenexpired', 'saveunauthorized']);
    });
});

describe('UnitOAuth', opts, () => {
    setup();
    it('testOAuth', async () => {
        // access_token travels as the query parameter and as the Bearer header: the host accepts it.
        const r = await app.open(await file.launch());
        expect(r.s).not.toBe('');
    });
    it('testAccessHeader', async () => {
        // access_header instead of access_token: only the header is sent. OpenCloud's collaboration service reads the token
        // from the query only, so it refuses it: the launch fails as Unauthorized, and no session exists.
        const launched = await file.launch();
        const r = await app.open(launched, {access_token: '', access_header: `Authorization: Bearer ${launched.form.access_token}\r\n\r\nX-Requested-With: XMLHttpRequest`});
        expect(r.status).toBe(401);
        expect(r.s).toBe('');
    });
    it('testWrongToken', async () => {
        const launched = await file.launch();
        const r = await app.open(launched, {access_token: 'nope'});
        expect(r.s).toBe('');
    });
});

// The tests below make the host misbehave: the WOPI calls of the app go to the real host, and the injector answers some
// of them in its place (test/opencloud.ts), as the overridable assert* of Collabora's WopiTestServer do.
const op = (r: Request) => r.headers.get('x-wopi-override') ?? (new URL(r.url).pathname.endsWith('/contents') ? 'GET_FILE' : 'CHECK_FILE_INFO');
const json = (status: number, body: object | string = '') => new Response(typeof body === 'string' ? body : JSON.stringify(body), {status});

describe('UnitWOPIHttpHeaders', opts, () => {
    setup();
    it('testHttpHeaders', async () => {
        const launched = await file.launch();
        const r = await app.open(launched);
        await app.op('save', {s: r.s, content: 'x'});
        await app.op('saveas', {s: r.s, content: 'x', filename: `/h-${Date.now()}.txt`});
        for (const q of app.requests) {
            // Authorization is the Bearer header of the token, X-Requested-With is the header of access_header.
            expect(q.headers.get('authorization')).toBe(`Bearer ${launched.form.access_token}`);
        }
        expect(app.requests.map(op)).toEqual(expect.arrayContaining(['CHECK_FILE_INFO', 'GET_FILE', 'PUT', 'PUT_RELATIVE']));
        files.push(new DavFile(`h-${Date.now()}.txt`));
    });
});

describe('UnitWOPIFileUrl', opts, () => {
    for (const state of ['Valid', 'Invalid', 'Absent'] as const) {
        describe(state, () => {
            setup();
            it('testFileUrl', async () => {
                let fileUrlHits = 0;
                let getFile = 0;
                app.intercept((req) => {
                    const u = new URL(req.url);
                    if (u.pathname === '/wopi/files/file-url') return fileUrlHits++, new Response('from file url');
                    if (u.pathname === '/wopi/files/invalid') return json(404);
                    if (op(req) === 'GET_FILE') getFile++;
                    if (op(req) !== 'CHECK_FILE_INFO') return undefined;
                    return async (res) => {
                        const info = await res.json();
                        if (state === 'Valid') info.FileUrl = `${u.origin}/wopi/files/file-url`;
                        if (state === 'Invalid') info.FileUrl = `${u.origin}/wopi/files/invalid`;
                        return new Response(JSON.stringify(info), {status: 200});
                    };
                });
                const r = await app.open(await file.launch());
                expect(r.s).not.toBe('');
                // The default URL should not be used when a valid FileUrl is provided.
                expect(fileUrlHits).toBe(state === 'Valid' ? 1 : 0);
                expect(getFile).toBe(state === 'Valid' ? 0 : 1);
                // Always the default URI must be used for PutFile.
                expect((await app.op('save', {s: r.s, content: 'x'})).json.ok).toBe(true);
                expect(new URL(app.requests.at(-1)!.url).pathname).toMatch(/\/contents$/);
            });
        });
    }
});

describe('UnitWOPIHttpRedirect', opts, () => {
    setup();
    it('testRedirect', async () => {
        const launched = await file.launch();
        let first = true;
        app.intercept((req) => {
            if (op(req) === 'CHECK_FILE_INFO' && first) {
                first = false;
                const u = new URL(req.url);
                u.searchParams.set('access_token', launched.form.access_token);
                return new Response(null, {status: 302, headers: {location: u.toString()}});
            }
        });
        expect((await app.open(launched)).s).not.toBe('');
        expect(app.requests.map(op).filter((o) => o === 'CHECK_FILE_INFO')).toHaveLength(2);
    });
    it('testRedirectLoop', async () => {
        app.intercept((req) => (op(req) === 'CHECK_FILE_INFO' ? new Response(null, {status: 302, headers: {location: req.url}}) : undefined));
        const r = await app.open(await file.launch());
        expect(r.s).toBe('');
        // HTTP_REDIRECTION_LIMIT
        expect(app.requests.length).toBeLessThanOrEqual(22);
    });
});

describe('UnitWopiLockFail', opts, () => {
    setup({WOPI_LOCKING_REFRESH: '1'});
    it('testLockFail', async () => {
        const tokens: string[] = [];
        app.intercept((req) => {
            if (op(req) !== 'LOCK') return undefined;
            tokens.push(req.headers.get('x-wopi-lock')!);
            return tokens.length === 1 ? undefined : json(503);
        });
        await app.open(await file.launch());
        await sleep(3500);
        // Lock, then a refresh with the same token that fails: it is not refreshed again.
        expect(tokens).toHaveLength(2);
        expect(tokens[1]).toBe(tokens[0]);
    });
});

describe('UnitWOPIUnavailable', opts, () => {
    setup();
    it('testUnavailable', async () => {
        app.intercept((req) => (['LOCK', 'UNLOCK'].includes(op(req)) ? json(503) : op(req) === 'PUT' ? json(500) : undefined));
        const r = await app.open(await file.launch());
        // The lock was refused: the document is read-only, and never uploaded.
        const res = await app.op('save', {s: r.s, content: 'a'});
        expect(res.json.ok).toBe(false);
        expect(app.requests.map(op)).not.toContain('PUT');
        expect(await file.content()).toBe('Hello, world');
    });
});

describe('UnitFailUpload', opts, () => {
    setup();
    it('testFailUpload', async () => {
        app.intercept((req) => (op(req) === 'PUT' ? json(500) : undefined));
        const r = await app.open(await file.launch());
        const res = await app.op('save', {s: r.s, content: 'a'});
        expect(res.json.ok).toBe(false);
        expect(res.json.kind).toBe('savefailed');
        // The timestamp of the file is read again from the host (DocumentBroker's SyncFileTimestamp).
        expect(app.requests.map(op).slice(-2)).toEqual(['PUT', 'CHECK_FILE_INFO']);
    });
    it('testFailUploadModified', async () => {
        let puts = 0;
        app.intercept((req) => {
            if (op(req) !== 'PUT') return undefined;
            puts++;
            expect(puts).toBeLessThanOrEqual(3);
            expect(req.headers.get('x-cool-wopi-ismodifiedbyuser')).toBe('true');
            expect(req.headers.get('x-cool-wopi-isautosave')).toBe('false');
            expect(req.headers.get('x-cool-wopi-isexitsave')).toBe(puts < 3 ? 'false' : 'true');
            return puts < 3 ? json(500) : undefined;
        });
        const r = await app.open(await file.launch());
        const body = {s: r.s, content: 'a', modifiedByUser: true, autosave: false};
        expect((await app.op('save', body)).json.ok).toBe(false);
        expect((await app.op('save', body)).json.ok).toBe(false);
        expect((await app.op('save', {...body, exitSave: true})).json.ok).toBe(true);
        expect(await file.content()).toBe('a');
    });
    it('testFailUploadClose', async () => {
        app.intercept((req) => {
            if (op(req) !== 'PUT') return undefined;
            // Not a legacy server: X-COOL is sent and X-LOOL is not.
            expect(req.headers.get('x-cool-wopi-ismodifiedbyuser')).toBe('true');
            expect(req.headers.has('x-lool-wopi-ismodifiedbyuser')).toBe(false);
            expect(req.headers.has('x-lool-wopi-isautosave')).toBe(false);
        });
        const r = await app.open(await file.launch());
        expect((await app.op('save', {s: r.s, content: 'a', modifiedByUser: true, exitSave: true, unlockAfter: true})).json.ok).toBe(true);
        expect(await file.locked()).toBe(false);
    });
});

describe('UnitExpiredToken', opts, () => {
    setup();
    it('testExpiredToken', async () => {
        app.intercept((req) => (op(req) === 'PUT' ? json(404) : undefined));
        const r = await app.open(await file.launch());
        expect((await app.op('save', {s: r.s, content: 'a'})).json.ok).toBe(false);
        expect(app.requests.filter((q) => op(q) === 'PUT')).toHaveLength(1);
    });
});

describe('UnitWOPIDocumentConflict', opts, () => {
    setup();
    it('testDocumentConflict', async () => {
        app.intercept((req) => (op(req) === 'PUT' ? json(409, {COOLStatusCode: 1010}) : undefined));
        const r = await app.open(await file.launch());
        const res = await app.op('save', {s: r.s, content: 'a'});
        expect(res.json.ok).toBe(false);
        expect(res.json.kind).toBe('documentconflict');
        expect(res.json.reason).toBe('Conflict: Document changed in storage');
    });
    it('testSaveTooLarge', async () => {
        app.intercept((req) => (op(req) === 'PUT' ? json(413) : undefined));
        const r = await app.open(await file.launch());
        const res = await app.op('save', {s: r.s, content: 'a'});
        expect(res.json.kind).toBe('savetoolarge');
        // Every session of the document is read-only from now on.
        expect((await app.op('save', {s: r.s, content: 'a'})).json.kind).toBe('readonly');
    });
});

describe('UnitWOPITransientConnectFault', opts, () => {
    setup();
    it('testTransientConnectFault', async () => {
        let faulted = false;
        app.intercept((req) => {
            if (op(req) === 'PUT' && !faulted) return (faulted = true), new TypeError('error trying to connect: Connection refused');
        });
        const r = await app.open(await file.launch());
        // The first upload fails on the connection: save failed. The next one is retried, and succeeds.
        const failed = await app.op('save', {s: r.s, content: 'a'});
        expect(failed.json.ok).toBe(false);
        expect(failed.json.kind).toBe('savefailed');
        expect((await app.op('save', {s: r.s, content: 'a'})).json.ok).toBe(true);
        expect(await file.content()).toBe('a');
    });
});
