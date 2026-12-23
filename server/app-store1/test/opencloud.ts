// The WOPI host of the tests is the OpenCloud of server/docker-compose.yaml (its collaboration service, behind Caddy), as
// plaat.fm's e2e is: files are made over WebDAV, launched through POST /app/launch, and checked over WebDAV again.
// The app under test is metro.config.js loaded fresh in this process, so each test has a server of its own.
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import {createRequire} from 'node:module';
import process from 'node:process';

const OPENCLOUD = process.env.OPENCLOUD_URL ?? 'http://127.0.0.1:9200';
const auth = {Authorization: `Basic ${Buffer.from('admin:admin').toString('base64')}`};

const dav = async (method: string, file: string, init: RequestInit = {}) =>
    fetch(`${OPENCLOUD}/dav/spaces/${encodeURIComponent(await personalDrive())}/${encodeURIComponent(file)}`, {method, ...init, headers: {...auth, ...(init.headers as object)}});

let drive = '';
async function personalDrive() {
    if (drive) return drive;
    const res = await fetch(`${OPENCLOUD}/graph/v1.0/drives`, {headers: auth});
    const {value} = (await res.json()) as {value: {id: string; driveType: string}[]};
    return (drive = value.find((d) => d.driveType === 'personal')!.id);
}

/** A file of the personal space of the admin, with its WebDAV view. */
export class DavFile {
    constructor(readonly name: string) {}

    static async create(content = 'Hello, world', name = `unit-${crypto.randomUUID().slice(0, 8)}.txt`) {
        const file = new DavFile(name);
        await file.set(content);
        return file;
    }

    async set(content: string) {
        const res = await dav('PUT', this.name, {body: content});
        if (res.status !== 201 && res.status !== 204) throw new Error(`PUT ${this.name}: ${res.status}`);
    }

    async content() {
        return (await dav('GET', this.name)).text();
    }

    async id() {
        const res = await dav('PROPFIND', this.name, {
            headers: {Depth: '0'},
            body: '<?xml version="1.0"?><d:propfind xmlns:d="DAV:" xmlns:oc="http://owncloud.org/ns"><d:prop><oc:fileid/></d:prop></d:propfind>',
        });
        return /<oc:fileid>([^<]*)/.exec(await res.text())![1];
    }

    /** Whether the file holds a WebDAV lock, which is what a WOPI Lock is on the server. */
    async locked() {
        const res = await dav('PROPFIND', this.name, {
            headers: {Depth: '0', 'Content-Type': 'application/xml'},
            body: '<?xml version="1.0"?><d:propfind xmlns:d="DAV:"><d:prop><d:lockdiscovery/></d:prop></d:propfind>',
        });
        return /<d:activelock>/i.test(await res.text());
    }

    async exists() {
        return (await dav('HEAD', this.name)).ok;
    }

    async remove() {
        await dav('DELETE', this.name);
    }

    /** POST /app/launch: the app_url and the form a frame posts to it. */
    async launch(viewMode: 'write' | 'read' = 'write') {
        const url = new URL(`${OPENCLOUD}/app/launch`);
        url.search = new URLSearchParams({app_name: 'Office', file_id: await this.id(), view_mode: viewMode}).toString();
        const res = await fetch(url, {method: 'POST', headers: auth});
        if (!res.ok) throw new Error(`app/launch: ${res.status} ${await res.text()}`);
        const json = (await res.json()) as {app_url: string; form_parameters: Record<string, string>};
        return {wopiSrc: new URL(json.app_url).searchParams.get('WOPISrc')!, appUrl: json.app_url, form: json.form_parameters};
    }
}

export const proofKeyFile = () => {
    const file = path.join(os.tmpdir(), `wopi-proof-${process.pid}.pem`);
    fs.writeFileSync(file, crypto.generateKeyPairSync('rsa', {modulusLength: 2048}).privateKey.export({type: 'pkcs1', format: 'pem'}));
    return file;
};

export type App = Awaited<ReturnType<typeof startApp>>;

export async function startApp(env: Record<string, string> = {}) {
    let middleware: http.RequestListener = (_req, res) => res.writeHead(500).end('not loaded');
    const server = http.createServer((req, res) => middleware(req, res));
    const port = await new Promise<number>((resolve) => server.listen(0, '127.0.0.1', () => resolve((server.address() as {port: number}).port)));
    const base = `http://127.0.0.1:${port}`;
    const saved = {...process.env};
    Object.assign(process.env, {BASE_URL: base, WOPI_HOSTS: 'localhost', ...env});
    // A fresh load of metro.config.js, as a fresh server: its sessions, hosts and proof key are its own.
    const require = createRequire(import.meta.url);
    const file = require.resolve('../metro.config.js');
    delete require.cache[file];
    const config = require(file);
    middleware = config.server.enhanceMiddleware((_req: http.IncomingMessage, res: http.ServerResponse) => res.writeHead(404).end('metro'));
    for (const k of Object.keys(process.env)) if (!(k in saved)) delete process.env[k];
    Object.assign(process.env, saved);

    const post = async (url: string, body: object) => {
        const res = await fetch(`${base}${url}`, {method: 'POST', headers: {'content-type': 'application/json'}, body: JSON.stringify(body)});
        const text = await res.text();
        let json: any;
        try {
            json = JSON.parse(text);
        } catch {
            json = text;
        }
        return {status: res.status, json};
    };

    // Fault injection on the WOPI calls the app makes to the real host (/wopi/files/...): the handler sees the request and
    // may answer in place of the host (a Response), throw (a connection fault), or return a function that rewrites the
    // host's own response. Everything else, and every call the handler leaves alone, goes to the host.
    const realFetch = globalThis.fetch;
    const requests: Request[] = [];
    let handler: (r: Request, n: number) => Response | Error | ((res: Response) => Promise<Response>) | undefined | Promise<any> = () => undefined;
    globalThis.fetch = async (input: any, init?: any) => {
        const req = new Request(input, init);
        if (!new URL(req.url).pathname.startsWith('/wopi/files/') || new URL(req.url).port === String(port)) return realFetch(input, init);
        requests.push(req.clone());
        const out = await handler(req.clone(), requests.length);
        if (out instanceof Error) throw out;
        if (out instanceof Response) return out;
        const res = await realFetch(req);
        return typeof out === 'function' ? out(res) : res;
    };

    return {
        base,
        wopi: config.wopi,
        requests,
        intercept(fn: typeof handler) {
            handler = fn;
        },
        stop: () => {
            globalThis.fetch = realFetch;
            server.closeAllConnections();
            server.close();
        },
        /** What a frame does: posts the form of /app/launch to the app_url. Returns the session id (s). */
        async open(launched: {wopiSrc: string; form: Record<string, string>}, fields: Record<string, string> = {}) {
            const res = await fetch(`${base}/text?WOPISrc=${encodeURIComponent(launched.wopiSrc)}`, {
                method: 'POST',
                redirect: 'manual',
                headers: {'content-type': 'application/x-www-form-urlencoded'},
                body: new URLSearchParams({...launched.form, ...fields}),
            });
            const location = res.headers.get('location') ?? '';
            return {status: res.status, text: await res.text(), location, s: location.split('s=')[1] ?? ''};
        },
        op: (name: string, body: object = {}) => post(`/wopi/${name}`, body),
        async view(s: string) {
            const res = await fetch(`${base}/session/${s}`);
            const text = await res.text();
            return {status: res.status, json: res.ok ? JSON.parse(text) : text};
        },
    };
}
