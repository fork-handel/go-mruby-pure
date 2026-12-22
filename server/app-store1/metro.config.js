// A WOPI client host, as Collabora is one: it publishes a discovery document, OpenCloud's collaboration
// service launches into an app's endpoint, and it talks back over WOPI. Every app of the host is declared in
// public/config.json and is a route of the Expo Router project (src/app). An app that declares extensions
// is a file editor and is given the file; one that declares none is a regular app and is given the token.
//
// A Deno + Expo project: this config IS the server. `deno task serve` runs Expo, whose Metro bundles the
// routes, and enhanceMiddleware below adds the WOPI routes in front of Metro's own middleware.
const { getDefaultConfig } = require("expo/metro-config");

const PORT = Number(process.env.PORT ?? "8081");
const BASE = process.env.BASE_URL ?? `http://127.0.0.1:${PORT}`;

// The apps this host serves, as Collabora serves writer, calc and impress from one host. The declaration is
// public/config.json -- a public file, served as it is -- and the discovery document and the endpoints
// (`/<id>`) follow from it.
const fs = require("node:fs");
const path = require("node:path");
const CONFIG = fs.readFileSync(path.join(__dirname, "public/config.json"), "utf8");
const APPS = JSON.parse(CONFIG).apps.map(({ appInfo }) => ({
  id: appInfo.id,
  name: appInfo.name,
  extensions: (appInfo.extensions ?? []).map((claim) => claim.extension),
}));
const appFor = (pathname) => APPS.find((app) => pathname === `/${app.id}`);
// Same shape as Collabora's own /hosting/discovery: one default `edit` action
// per extension. OpenCloud (collaboration service) picks the URL, and whether
// the file opens read-only or writable is then decided by the WOPI token's
// view mode -> CheckFileInfo UserCanWrite, not by a separate `view` action.
function discovery() {
  const apps = APPS.map((app) => {
    // An app with no file is listed where a file type would be, under its own id, so the collaboration
    // service finds its endpoint the way it finds a file's.
    const actions = (app.extensions.length ? app.extensions : [app.id])
      .map((ext) => `        <action default="true" ext="${ext}" name="edit" urlsrc="${BASE}/${app.id}?"/>`)
      .join("\n");
    return `    <app name="${app.name}" favIconUrl="${BASE}/icon.png">\n${actions}\n    </app>`;
  }).join("\n");
  return `<?xml version="1.0" encoding="utf-8"?>
<wopi-discovery>
  <net-zone name="external-https">
${apps}
  </net-zone>
</wopi-discovery>`;
}

// One WOPI call. Returns [status, bodyText]; never throws on HTTP errors.
// The WOPI host is OpenCloud behind Caddy's dev root: DENO_CERT points at
// server/docker/caddy-root.crt (compose and the flake app both set it).
async function wopiFull(src, token, suffix = "", init = {}) {
  const url = new URL(src);
  url.pathname = url.pathname.replace(/\/$/, "") + suffix;
  url.searchParams.append("access_token", token);
  const res = await fetch(url, init);
  return [res.status, await res.text(), res.headers];
}

// The same call for a file that is not text: the bytes, base64, so they cross into the page whole.
async function wopiBase64(src, token, suffix) {
  const url = new URL(src);
  url.pathname = url.pathname.replace(/\/$/, "") + suffix;
  url.searchParams.append("access_token", token);
  const res = await fetch(url);
  return [res.status, Buffer.from(await res.arrayBuffer()).toString("base64")];
}

async function wopi(src, token, suffix = "", init = {}) {
  const [status, body] = await wopiFull(src, token, suffix, init);
  return [status, body];
}

function reply(res, code, body, ctype = "text/plain", extra = {}) {
  const buf = typeof body === "string" ? Buffer.from(body) : body;
  res.writeHead(code, { "Content-Type": ctype, "Content-Length": buf.length, ...extra });
  res.end(buf);
}

function readBody(req) {
  return new Promise((resolve) => {
    const chunks = [];
    req.on("data", (c) => chunks.push(c));
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
  });
}

// What the host handed over for one launch -- the file, its lock and the token -- kept here and given to the
// route that is the app, over the same origin, under an id only the launch's redirect knows.
const SESSIONS = new Map();
const SESSION_TTL = 24 * 60 * 60 * 1000;

function createSession(store) {
  const now = Date.now();
  for (const [id, session] of SESSIONS) if (now - session.at > SESSION_TTL) SESSIONS.delete(id);
  const id = crypto.randomUUID();
  SESSIONS.set(id, { at: now, store });
  return id;
}

// Collabora's launch contract (wsd/FileServer.cpp): the host POSTs a form to
// the app URL (WOPISrc and lang in the query string) carrying access_token,
// access_token_ttl, ui_defaults, css_variables and optionally
// postmessage_origin / permission. We take form fields over query params.
function redirect(res, app, sid) {
  res.writeHead(303, { location: `/${app.id}?s=${sid}`, "cache-control": "no-store" });
  res.end();
}

async function openEditor(res, app, params) {
  const src = params.get("WOPISrc") ?? "";
  const token = params.get("access_token") ?? "";
  if (!src || !token) return reply(res, 401, "Not authorized: no WOPISrc/access_token. Open this file from the host app.");
  const [status, infoText] = await wopi(src, token);
  if (!app.extensions.length) {
    // A regular app: the token has no file behind it, so a token the host accepts answers "no such file".
    if (status === 401 || status === 403) return reply(res, 401, `Not authorized: the host refused the access token (${status}).`);
    if (status !== 200 && status !== 404) return reply(res, 502, `The host could not check the access token: ${status}.`);
    return redirect(res, app, createSession({ appName: app.name, src, token }));
  }
  if (status === 401 || status === 403 || status === 404) return reply(res, 401, `Not authorized: the host refused the access token (${status}).`);
  if (status !== 200) return reply(res, 502, `CheckFileInfo failed: ${status} ${infoText.slice(0, 300)}`);
  const info = JSON.parse(infoText);
  const [status2, content] = await wopiBase64(src, token, "/contents");
  if (status2 === 401 || status2 === 403) return reply(res, 401, `Not authorized: the host refused the access token (${status2}).`);
  if (status2 !== 200) return reply(res, 502, `GetFile failed: ${status2} ${content.slice(0, 300)}`);

  // Same rules as Collabora: view mode, permission=readonly or a host that
  // says UserCanWrite=false opens read-only.
  let writable = info.UserCanWrite === true && params.get("permission") !== "readonly";

  // Lock on load when the host supports locks; if somebody else holds the
  // lock the document opens read-only (Collabora does the same).
  const lock = crypto.randomUUID();
  let lockFailure = "";
  if (writable && info.SupportsLocks) {
    const [lstatus, , headers] = await wopiFull(src, token, "", {
      method: "POST",
      headers: { "X-WOPI-Override": "LOCK", "X-WOPI-Lock": lock },
    });
    if (lstatus !== 200) {
      writable = false;
      lockFailure = headers.get("X-WOPI-LockFailureReason") ?? `lock failed (${lstatus})`;
    }
  }

  const sid = createSession({
    appName: app.name,
    encoding: "base64",
    lang: params.get("lang") ?? "en",
    fileName: info.BaseFileName ?? "",
    breadcrumbName: info.BreadcrumbDocName ?? info.BaseFileName ?? "",
    writable,
    lock: writable && info.SupportsLocks ? lock : "",
    lockFailure,
    lastModified: info.LastModifiedTime ?? "",
    content,
    src,
    token,
    tokenTtl: Number(params.get("access_token_ttl") ?? "0") || 0,
    uiDefaults: params.get("ui_defaults") ?? "",
    cssVariables: params.get("css_variables") ?? "",
    // Collabora: form value first, then CheckFileInfo's PostMessageOrigin, else "*".
    postMessageOrigin: params.get("postmessage_origin") || info.PostMessageOrigin || "*",
    info: {
      userCanNotWriteRelative: info.UserCanNotWriteRelative !== false,
      supportsUpdate: info.SupportsUpdate !== false,
      supportsRename: Boolean(info.SupportsRename),
      userCanRename: Boolean(info.UserCanRename),
      hideSaveOption: Boolean(info.HideSaveOption),
      hidePrintOption: Boolean(info.HidePrintOption || info.DisablePrint),
      hideExportOption: Boolean(info.HideExportOption),
      disableCopy: Boolean(info.DisableCopy),
      userFriendlyName: info.UserFriendlyName ?? "",
      userId: info.UserId ?? "",
      isAnonymousUser: Boolean(info.IsAnonymousUser),
    },
  });
  redirect(res, app, sid);
}

// UTF-7 modified-base64 for X-WOPI-SuggestedTarget (WOPI requires UTF-7).
function utf7(str) {
  let out = "";
  let run = "";
  const flush = () => {
    if (!run) return;
    const buf = Buffer.alloc(run.length * 2);
    for (let i = 0; i < run.length; i++) buf.writeUInt16BE(run.charCodeAt(i), i * 2);
    out += "+" + buf.toString("base64").replace(/=+$/, "") + "-";
    run = "";
  };
  for (const ch of str) {
    if (/[A-Za-z0-9'(),\-./:? !"#$%&*;<=>@\[\]^_`{|}]/.test(ch)) { flush(); out += ch; }
    else if (ch === "+") { flush(); out += "+-"; }
    else run += ch;
  }
  flush();
  return out;
}

// The browser never talks WOPI itself: every host call is proxied here so
// the access token stays server-side-authorised and cert handling is in one
// place. Operations mirror what Collabora's wsd (WopiStorage.cpp) sends.
// Same-origin only (no CORS header): these act with the user's WOPI token.
function json(res, obj) {
  reply(res, 200, JSON.stringify(obj), "application/json");
}

async function wopiOp(res, op, d) {
  const { src, token, lock } = d;
  if (!src || !token) return reply(res, 400, "src and token are required");
  const lockHdr = lock ? { "X-WOPI-Lock": lock } : {};
  switch (op) {
    case "refresh":
    case "unlock": {
      const [status, body, h] = await wopiFull(src, token, "", {
        method: "POST",
        headers: { "X-WOPI-Override": op === "unlock" ? "UNLOCK" : "REFRESH_LOCK", ...lockHdr },
      });
      return status === 200
        ? json(res, { ok: true })
        : json(res, { ok: false, status, reason: h.get("X-WOPI-LockFailureReason") ?? body.slice(0, 300) });
    }
    case "save": {
      // PutFile with the headers wsd sets: IsModifiedByUser / IsAutosave /
      // IsExitSave, and the timestamp the host gave us for conflict detection.
      const headers = {
        "X-WOPI-Override": "PUT",
        ...lockHdr,
        "X-LOOL-WOPI-IsModifiedByUser": String(Boolean(d.modifiedByUser)),
        "X-LOOL-WOPI-IsAutosave": String(Boolean(d.autosave)),
        "X-LOOL-WOPI-IsExitSave": String(Boolean(d.exitSave)),
      };
      if (d.timestamp) headers["X-LOOL-WOPI-Timestamp"] = d.timestamp;
      if (d.extendedData) headers["X-LOOL-WOPI-ExtendedData"] = d.extendedData;
      const [status, body] = await wopi(src, token, "/contents", {
        method: "POST",
        body: Buffer.from(d.content ?? "", d.encoding === "base64" ? "base64" : "utf8"),
        headers,
      });
      if (d.unlockAfter) {
        // Exit save: PutFile then Unlock in one go (sendBeacon on unload can't be ordered).
        await wopi(src, token, "", { method: "POST", headers: { "X-WOPI-Override": "UNLOCK", ...lockHdr } });
      }
      if (status !== 200) return json(res, { ok: false, status, reason: body.slice(0, 300) });
      let lastModified = "";
      try { lastModified = JSON.parse(body).LastModifiedTime ?? ""; } catch {}
      return json(res, { ok: true, lastModified });
    }
    case "saveas": {
      // PutRelativeFile, "suggested" flavour: the host picks a free name.
      const [status, body] = await wopi(src, token, "", {
        method: "POST",
        body: Buffer.from(d.content ?? "", d.encoding === "base64" ? "base64" : "utf8"),
        headers: {
          "X-WOPI-Override": "PUT_RELATIVE",
          "X-WOPI-Size": String(Buffer.from(d.content ?? "", d.encoding === "base64" ? "base64" : "utf8").length),
          "X-WOPI-SuggestedTarget": utf7(d.filename),
          "Content-Type": "application/octet-stream",
        },
      });
      if (status !== 200) return json(res, { ok: false, status, reason: body.slice(0, 300) });
      return json(res, { ok: true, ...JSON.parse(body) });
    }
    case "rename": {
      const [status, body] = await wopi(src, token, "", {
        method: "POST",
        headers: { "X-WOPI-Override": "RENAME_FILE", "X-WOPI-RequestedName": utf7(d.name), ...lockHdr },
      });
      if (status !== 200) return json(res, { ok: false, status, reason: body.slice(0, 300) });
      return json(res, { ok: true, ...JSON.parse(body) });
    }
  }
  return reply(res, 404, "unknown op");
}

const enhanceMiddleware = (metroMiddleware) => async (req, res, next) => {
  try {
    const url = new URL(req.url ?? "/", "http://localhost");
    const pathname = url.pathname;

    if (pathname === "/healthz") return reply(res, 200, "ok");
    if (pathname === "/config.json") {
      // The public config, as it is: free of user data, fetched cross-origin by the client.
      return reply(res, 200, CONFIG, "application/json", { "access-control-allow-origin": "*" });
    }
    if (pathname.startsWith("/hosting/discovery")) return reply(res, 200, discovery(), "application/xml");
    if (pathname.startsWith("/session/")) {
      // Same origin only (no CORS header): this is the file and the token.
      const session = SESSIONS.get(decodeURIComponent(pathname.slice("/session/".length)));
      if (!session) return reply(res, 401, "Not authorized: no such session.");
      return reply(res, 200, JSON.stringify(session.store), "application/json");
    }
    const app = appFor(pathname);
    if (app) {
      // An app's endpoint, as Collabora's: only for a launch that carries a token. The launch posts the token
      // form here; the page the redirect leads to is the app, and it needs the session the launch made.
      if (req.method === "POST") {
        const params = new URLSearchParams(url.search);
        const body = await readBody(req);
        const form = (req.headers["content-type"] ?? "").includes("json")
          ? new URLSearchParams(Object.entries(JSON.parse(body || "{}")).map(([k, v]) => [k, String(v)]))
          : new URLSearchParams(body);
        for (const [k, v] of form) params.set(k, v);
        return await openEditor(res, app, params);
      }
      if (!SESSIONS.has(url.searchParams.get("s") ?? "")) {
        return reply(res, 401, "Not authorized: no access token. Open this file from the host app.");
      }
    }
    if (pathname.startsWith("/wopi/") && req.method === "POST") {
      return await wopiOp(res, pathname.slice("/wopi/".length), JSON.parse((await readBody(req)) || "{}"));
    }
  } catch (err) {
    return reply(res, 500, String(err?.stack ?? err));
  }
  // Everything else (bundles, assets, status) is Metro's.
  return metroMiddleware(req, res, next);
};

const config = getDefaultConfig(__dirname);
// The port is Expo's (`expo start --port`); our middleware goes in front of its own.
config.server.enhanceMiddleware = enhanceMiddleware;

module.exports = config;
