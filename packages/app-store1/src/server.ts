import { EventEmitter } from "node:events";
import { Buffer } from "node:buffer";
import path from "node:path";
import process from "node:process";
import { middleware } from "./middleware.ts";

const ROOT = path.resolve(import.meta.dirname!, "..");
const DIST = path.join(ROOT, "dist");
const EXPO_URL = process.env.EXPO_URL ?? "";
const PORT = Number(process.env.PORT ?? "18002");
const HOST = process.env.HOST ?? "0.0.0.0";

const MIME: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".map": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".webp": "image/webp",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".ttf": "font/ttf",
  ".otf": "font/otf",
  ".wasm": "application/wasm",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
};

async function serveApp(req: Request, extraHeaders: Headers): Promise<Response> {
  const url = new URL(req.url);
  if (EXPO_URL) {
    const upstream = new URL(url.pathname + url.search, EXPO_URL);
    const headers = new Headers(req.headers);
    headers.set("host", upstream.host);
    const res = await fetch(upstream, { method: req.method, headers, body: req.body, redirect: "manual" });
    const out = new Headers(res.headers);
    for (const [k, v] of extraHeaders) out.set(k, v);
    return new Response(res.body, { status: res.status, headers: out });
  }
  const rel = path.normalize(decodeURIComponent(url.pathname)).replace(/^(\.\.(\/|\\|$))+/, "");
  const filePath = path.join(DIST, rel);
  if (filePath.startsWith(DIST + path.sep)) {
    try {
      const stat = await Deno.stat(filePath);
      if (stat.isFile) {
        const ext = path.extname(filePath).toLowerCase();
        const headers = new Headers(extraHeaders);
        headers.set("content-type", MIME[ext] ?? "application/octet-stream");
        return new Response(await Deno.readFile(filePath), { status: 200, headers });
      }
    } catch { /* fall through */ }
  }
  if ((req.method === "GET" || req.method === "HEAD") && !path.extname(url.pathname)) {
    try {
      const headers = new Headers(extraHeaders);
      headers.set("content-type", "text/html; charset=utf-8");
      return new Response(await Deno.readFile(path.join(DIST, "index.html")), { status: 200, headers });
    } catch { /* fall through */ }
  }
  return new Response("Not Found", { status: 404, headers: extraHeaders });
}

function runMiddleware(req: Request): Promise<Response> {
  const url = new URL(req.url);
  return new Promise((resolve) => {
    const nodeReq = new EventEmitter() as EventEmitter & {
      url: string;
      method: string;
      headers: Record<string, string>;
      socket: Record<string, unknown>;
      pipe: (dest: EventEmitter) => EventEmitter;
    };
    nodeReq.url = url.pathname + url.search;
    nodeReq.method = req.method;
    nodeReq.headers = Object.fromEntries(req.headers.entries());
    nodeReq.socket = {};
    nodeReq.pipe = (dest: EventEmitter & { write?: (c: unknown) => void; end?: () => void }) => {
      nodeReq.on("data", (c) => dest.write?.(c));
      nodeReq.on("end", () => dest.end?.());
      return dest;
    };

    const outHeaders = new Headers();
    let statusCode = 200;
    let headersSent = false;
    const chunks: Uint8Array[] = [];
    let resolved = false;
    const finish = (resp?: Response) => {
      if (resolved) return;
      resolved = true;
      resolve(resp ?? new Response(Buffer.concat(chunks), { status: statusCode, headers: outHeaders }));
    };

    const resEmitter = new EventEmitter();
    const nodeRes = Object.assign(resEmitter, {
      writable: true,
      get headersSent() { return headersSent; },
      setHeader(k: string, v: string | string[]) {
        if (Array.isArray(v)) {
          outHeaders.delete(k);
          for (const item of v) outHeaders.append(k, item);
        } else {
          outHeaders.set(k, String(v));
        }
      },
      getHeader(k: string) { return outHeaders.get(k); },
      writeHead(code: number, hdrs?: Record<string, string | string[]>) {
        statusCode = code;
        headersSent = true;
        if (hdrs) for (const [k, v] of Object.entries(hdrs)) this.setHeader(k, v);
      },
      write(chunk: Uint8Array | string) {
        headersSent = true;
        chunks.push(typeof chunk === "string" ? Buffer.from(chunk) : chunk);
        return true;
      },
      end(chunk?: Uint8Array | string) {
        if (chunk) this.write(chunk);
        resEmitter.emit("finish");
        finish();
      },
      destroy() { finish(new Response("Upstream error", { status: 502 })); },
    });

    const next = () => {
      serveApp(req, outHeaders).then(finish);
    };

    const handler = middleware(() => next());
    Promise.resolve(handler(nodeReq, nodeRes, next)).catch((err: unknown) => {
      finish(new Response(String((err as Error)?.stack ?? err), { status: 500 }));
    });

    if (req.body) {
      req.arrayBuffer().then((buf) => {
        if (buf.byteLength) nodeReq.emit("data", Buffer.from(buf));
        nodeReq.emit("end");
      }).catch(() => nodeReq.emit("end"));
    } else {
      queueMicrotask(() => nodeReq.emit("end"));
    }
  });
}

Deno.serve({ hostname: HOST, port: PORT, onListen: () => console.log(`app-store1 listening on http://${HOST}:${PORT}`) }, async (req) => {
  const res = await runMiddleware(req);
  const url = new URL(req.url);
  console.log(`${req.method} ${url.pathname}${url.search} ${res.status}`);
  return res;
});
