// StoreOne: a file editor host. A WOPI client like Collabora -- it publishes a
// discovery document, OpenCloud's collaboration service launches files into
// /edit, and it talks back over WOPI. It is not a regular app: it has no
// manifest and is not in /api/apps (that is app-store2's job).
//
// A Deno + Metro project: this config IS the server. Run it
// with `deno task serve` (deno run -A npm:metro serve) -- Metro's dev
// server listens on PORT, bundles editor.js, and enhanceMiddleware below
// adds the WOPI routes in front of Metro's own middleware. Everything
// else falls through to Metro.
const { getDefaultConfig, mergeConfig } = require("metro-config");

const PORT = Number(process.env.PORT ?? "9101");
const BASE = process.env.BASE_URL ?? `http://127.0.0.1:${PORT}`;

// The apps this host serves, as Collabora serves writer, calc and impress from one host: each is an
// <app> in the discovery document, with an endpoint of its own and the file types it opens. `bundle` is
// the client Metro builds for it; `binary` says the file is not text.
const APPS = [
  { id: "text", name: "StoreText", extensions: ["txt", "csv"], bundle: "editor", priority: true },
  { id: "images", name: "StoreImages", extensions: ["png", "jpg", "jpeg", "gif", "webp"], bundle: "image-editor", binary: true },
];
const appFor = (pathname) => APPS.find((app) => pathname === `/${app.id}`);
// Same shape as Collabora's own /hosting/discovery: one default `edit` action
// per extension. OpenCloud (collaboration service) picks the URL, and whether
// the file opens read-only or writable is then decided by the WOPI token's
// view mode -> CheckFileInfo UserCanWrite, not by a separate `view` action.
function discovery() {
  const apps = APPS.map((app) => {
    const actions = app.extensions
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

// The host's public config, which the client finds through the app provider list: each app's file
// types, and whether it is the one to open them -- ahead of the client's built-in editors. A file is
// launched as the "Office" provider because that is the provider the collaboration service registers.
function config() {
  return {
    apps: APPS.map((app) => ({
      appInfo: {
        id: app.id,
        name: app.name,
        extensions: app.extensions.map((extension) => ({
          extension,
          label: app.name,
          name: "Office",
          routeName: "preview",
          hasPriority: app.priority === true,
        })),
      },
    })),
  };
}

function readBody(req) {
  return new Promise((resolve) => {
    const chunks = [];
    req.on("data", (c) => chunks.push(c));
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
  });
}

function editorPage(store, app) {
  return `<!doctype html><html lang="${store.lang}"><head><meta charset="utf-8"><title>${app.name}</title></head><body>
<script>window.__STORE__ = ${JSON.stringify(store).replaceAll("</", "<\\/")};</script>
<script src="/${app.bundle}.bundle?platform=web&dev=true&hot=false"></script>
</body></html>`;
}

// Collabora's launch contract (wsd/FileServer.cpp): the host POSTs a form to
// the app URL (WOPISrc and lang in the query string) carrying access_token,
// access_token_ttl, ui_defaults, css_variables and optionally
// postmessage_origin / permission. We take form fields over query params.
async function openEditor(res, app, params) {
  const src = params.get("WOPISrc") ?? "";
  const token = params.get("access_token") ?? "";
  if (!src || !token) return reply(res, 401, "Not authorized: no WOPISrc/access_token. Open this file from the host app.");
  const [status, infoText] = await wopi(src, token);
  if (status === 401 || status === 403 || status === 404) return reply(res, 401, `Not authorized: the host refused the access token (${status}).`);
  if (status !== 200) return reply(res, 502, `CheckFileInfo failed: ${status} ${infoText.slice(0, 300)}`);
  const info = JSON.parse(infoText);
  const [status2, content] = app.binary ? await wopiBase64(src, token, "/contents") : await wopi(src, token, "/contents");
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

  reply(res, 200, editorPage({
    appName: app.name,
    encoding: app.binary ? "base64" : "utf8",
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
  }, app), "text/html; charset=utf-8");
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

// getDefaultConfig is async: merge into its result, don't mutate the promise.
module.exports = (async () =>
  mergeConfig(await getDefaultConfig(__dirname), {
    server: {
      port: PORT,
    enhanceMiddleware: (metroMiddleware) => async (req, res, next) => {
      try {
        const url = new URL(req.url ?? "/", "http://localhost");
        const pathname = url.pathname;

        if (pathname === "/healthz") return reply(res, 200, "ok");
        if (pathname === "/config.json") {
          // Public and free of user data, fetched cross-origin by the client.
          return reply(res, 200, JSON.stringify(config()), "application/json", { "access-control-allow-origin": "*" });
        }
        if (pathname.startsWith("/hosting/discovery")) return reply(res, 200, discovery(), "application/xml");
        if (pathname === "/") {
          const list = APPS.map((app) => `<li><a href="/${app.id}">${app.name}</a> (${app.extensions.map((e) => "." + e).join(", ")})</li>`).join("");
          return reply(res, 200,
            `<!doctype html><title>StoreOne</title><body style="font:14px system-ui;background:#222;color:#eee"><h1>StoreOne</h1><p>Test WOPI apps:</p><ul>${list}</ul></body>`,
            "text/html; charset=utf-8");
        }
        const app = appFor(pathname);
        if (app) {
          const params = new URLSearchParams(url.search);
          if (req.method === "POST") {
            const body = await readBody(req);
            const form = (req.headers["content-type"] ?? "").includes("json")
              ? new URLSearchParams(Object.entries(JSON.parse(body || "{}")).map(([k, v]) => [k, String(v)]))
              : new URLSearchParams(body);
            for (const [k, v] of form) params.set(k, v);
          }
          return await openEditor(res, app, params);
        }
        if (pathname.startsWith("/wopi/") && req.method === "POST") {
          return await wopiOp(res, pathname.slice("/wopi/".length), JSON.parse((await readBody(req)) || "{}"));
        }
      } catch (err) {
        return reply(res, 500, String(err?.stack ?? err));
      }
      // Everything else (bundles, assets, status) is Metro's.
      return metroMiddleware(req, res, next);
    },
    },
  }))();
