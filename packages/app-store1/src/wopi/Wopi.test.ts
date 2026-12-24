// The browser side, as Collabora's browser/ tests of Map.WOPI.js and Socket.ts define it: the origin a message is
// accepted from (_allowMessageOrigin) and the token expiry timers (resetTokenExpiryTimer / sessionExpiredWarning).
// Run with `deno test --unstable-sloppy-imports` (the sources are imported the way Metro resolves them).
import {afterEach, beforeEach, describe, it} from 'jsr:@std/testing@^1.0.0/bdd';
import {FakeTime} from 'jsr:@std/testing@^1.0.0/time';
import {expect} from 'jsr:@std/expect@^1.0.0';

import {Wopi} from './Wopi.ts';
import type {Hooks, Store} from './types.ts';

const g = globalThis as any;
const saved = {window: g.window, location: g.location};

const store = (extra: Partial<Store> = {}): Store => ({
    appName: 'text', encoding: 'base64', lang: 'en', fileName: 'a.txt', breadcrumbName: 'a.txt', writable: true, lockFailure: '',
    content: '', token: 'tok', tokenTtl: 0, uiDefaults: '', cssVariables: '', postMessageOrigin: 'https://host.example',
    frameAncestors: 'host.example:* other.example', info: {} as Store['info'], ...extra,
});
const hooks = (statuses: string[] = []): Hooks => ({
    getContent: () => ({content: '', encoding: 'utf8'}), setStatus: (t) => statuses.push(t), readOnly() {}, ended() {},
});
const event = (origin: string) => ({origin}) as MessageEvent;

let posted: any[];
beforeEach(() => {
    posted = [];
    const parent = {origin: 'https://parent.example', postMessage: (m: string, o: string) => posted.push({msg: JSON.parse(m), origin: o})};
    g.window = {parent, self: {}, addEventListener() {}, removeEventListener() {}};
    g.location = {ancestorOrigins: {contains: (o: string) => o === 'https://ancestor.example'}};
});
afterEach(() => {
    g.window = saved.window;
    g.location = saved.location;
});

describe('Map.WOPI.js _allowMessageOrigin', () => {
    it('accepts the parent', () => {
        expect(new Wopi(store(), hooks()).originAllowed(event('https://parent.example'))).toBe(true);
    });
    it('rejects a sandboxed (null) origin', () => {
        expect(new Wopi(store(), hooks()).originAllowed(event('null'))).toBe(false);
    });
    it('accepts the frame ancestors of the server, over http and https, with any port', () => {
        const w = new Wopi(store(), hooks());
        expect(w.originAllowed(event('https://host.example'))).toBe(true);
        expect(w.originAllowed(event('http://host.example:9200'))).toBe(true);
        expect(w.originAllowed(event('https://other.example'))).toBe(true);
    });
    it('caches the origin that was good', () => {
        const w = new Wopi(store(), hooks());
        w.originAllowed(event('https://host.example'));
        expect(w.cachedGoodOrigin).toBe('https://host.example');
    });
    it('accepts a chrome ancestor origin', () => {
        expect(new Wopi(store({frameAncestors: ''}), hooks()).originAllowed(event('https://ancestor.example'))).toBe(true);
    });
    it('rejects everything else', () => {
        const w = new Wopi(store(), hooks());
        expect(w.originAllowed(event('https://evil.example'))).toBe(false);
        expect(w.originAllowed(event('https://evilhost.example'))).toBe(false);
    });
});

describe('Socket.ts token expiry timers', () => {
    let time: FakeTime;
    beforeEach(() => (time = new FakeTime()));
    afterEach(() => time.restore());

    const expiring = () => posted.filter((p) => p.msg.MessageId === 'App_TokenExpiring');

    it('warns 15 minutes before access_token_ttl', () => {
        const w = new Wopi(store({tokenTtl: Date.now() + 3_600_000}), hooks());
        w.resetTokenExpiryTimer();
        time.tick(44 * 60_000);
        expect(expiring()).toHaveLength(0);
        time.tick(60_000 + 1);
        expect(expiring()).toHaveLength(1);
        expect(expiring()[0].origin).toBe('https://host.example');
        expect(expiring()[0].msg.Values.Timeout).toBeLessThanOrEqual(15 * 60_000);
        w.clearTimers();
    });
    it('warns at once when already inside the window, then again every 2 minutes', () => {
        const statuses: string[] = [];
        const w = new Wopi(store({tokenTtl: Date.now() + 60_000}), hooks(statuses));
        w.resetTokenExpiryTimer();
        expect(expiring()).toHaveLength(1);
        for (let i = 0; i < 40; i++) time.tick(120_000);
        expect(expiring()).toHaveLength(41);
        expect(statuses.at(-1)).toBe('session expired');
        w.clearTimers();
    });
    it('has no timer without a ttl, and none with ttl 0', () => {
        const w = new Wopi(store({tokenTtl: 0}), hooks());
        w.resetTokenExpiryTimer();
        time.tick(24 * 3_600_000);
        expect(expiring()).toHaveLength(0);
    });
    it('is restarted by a new token', () => {
        const w = new Wopi(store({tokenTtl: Date.now() + 60_000}), hooks());
        w.op = () => Promise.resolve({retry: false}) as any;
        w.resetTokenExpiryTimer();
        expect(expiring()).toHaveLength(1);
        w.resetAccessToken({token: 'new', ttl: String(Date.now() + 3_600_000)});
        time.tick(30 * 60_000);
        expect(expiring()).toHaveLength(1);
        w.clearTimers();
    });
});

describe('DocumentBroker::autoSave', () => {
    let time: FakeTime;
    beforeEach(() => (time = new FakeTime()));
    afterEach(() => time.restore());

    const make = () => {
        const w = new Wopi(store(), hooks());
        const saves: any[] = [];
        w.op = (_name, body) => (saves.push(body), Promise.resolve({ok: true})) as any;
        w.hooks.getContent = () => ({content: 'x', encoding: 'utf8'});
        w.start();
        return {w, saves};
    };

    it('saves a modified document after 30 s without activity', async () => {
        const {w, saves} = make();
        time.tick(60_000);
        expect(saves).toHaveLength(0); // unmodified: nothing to save
        w.edited();
        await time.tickAsync(29_000);
        expect(saves).toHaveLength(0);
        await time.tickAsync(2_000);
        expect(saves).toHaveLength(1);
        expect(saves[0].autosave).toBe(true);
        expect(saves[0].modifiedByUser).toBe(true);
        // Saved: it is not saved again.
        await time.tickAsync(120_000);
        expect(saves).toHaveLength(1);
        w.clearTimers();
    });
    it('does not save while the user keeps editing, until 5 minutes since the last save', async () => {
        const {w, saves} = make();
        for (let i = 0; i < 28; i++) {
            w.edited();
            await time.tickAsync(10_000);
        }
        expect(saves).toHaveLength(0);
        for (let i = 0; i < 3; i++) {
            w.edited();
            await time.tickAsync(10_000);
        }
        expect(saves).toHaveLength(1);
        w.clearTimers();
    });
    it('tries again an idle interval after a failed save', async () => {
        const {w, saves} = make();
        w.op = (_n, b) => (saves.push(b), Promise.resolve({ok: false, reason: 'boom'})) as any;
        w.edited();
        await time.tickAsync(31_000);
        expect(saves).toHaveLength(1);
        await time.tickAsync(20_000);
        expect(saves).toHaveLength(1);
        await time.tickAsync(12_000);
        expect(saves).toHaveLength(2);
        w.clearTimers();
    });
    it('never saves a read-only document', async () => {
        const w = new Wopi(store({writable: false}), hooks());
        const saves: any[] = [];
        w.op = (_n, b) => (saves.push(b), Promise.resolve({ok: true})) as any;
        w.start();
        w.edited();
        await time.tickAsync(600_000);
        expect(saves).toHaveLength(0);
        w.clearTimers();
    });
});
