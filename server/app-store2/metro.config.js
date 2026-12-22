// StoreTwo: a regular app host. Deployed like the WOPI hosts -- a backend of
// the collaboration service, launched through /app/launch, which POSTs the
// token form (access_token, access_token_ttl) to this app's URL -- but there
// is no file behind the token.
//
// A Deno + Metro project: this config IS the server. `deno task serve` runs
// Metro, which bundles each app in apps/; enhanceMiddleware serves the routes below in
// front of Metro's own middleware.

const { getDefaultConfig, mergeConfig } = require("metro-config");

const PORT = Number(process.env.PORT ?? "9102");
const BASE = process.env.BASE_URL ?? `http://127.0.0.1:${PORT}`;

// The apps this host serves, as Collabora serves writer, calc and impress from one host: every file in
// apps/ is one. Each declares itself (`exports.app`) -- its endpoint `/<id>` and its discovery entry -- and is
// itself the client Metro bundles at /apps/<id>.bundle.
const fs = require("node:fs");
const path = require("node:path");
const APPS = fs
  .readdirSync(path.join(__dirname, "apps"))
  .filter((file) => file.endsWith(".js"))
  .sort()
  .map((file) => require(`./apps/${file}`).app);

// The discovery document, as the WOPI editors publish theirs. An app with no file is listed where a file
// type would be, under its own id, so the collaboration service finds its endpoint the way it finds a file's.
function discovery() {
  const apps = APPS.map(
    (app) => `    <app name="${app.name}">
        <action default="true" ext="${app.id}" name="edit" urlsrc="${BASE}/${app.id}?"/>
    </app>`,
  ).join("\n");
  return `<?xml version="1.0" encoding="utf-8"?>
<wopi-discovery>
  <net-zone name="external-https">
${apps}
  </net-zone>
</wopi-discovery>`;
}

function reply(res, code, body, ctype = "text/plain", extra = {}) {
  res.writeHead(code, { "content-type": ctype, "cache-control": "no-store", ...extra });
  res.end(body);
}

// The host's public config: who each app is, and the extensions it contributes. The menu entry is how an
// app gets into the client's app switcher -- the client is told nothing else about it.
function config() {
  return {
    apps: APPS.map((app) => ({
      appInfo: { id: app.id, name: app.name, icon: app.icon, extensions: [] },
      extensions: [
        {
          id: `app.${app.id}.menuItem`,
          type: "appMenuItem",
          extensionPointIds: ["app.runtime.header.app-menu"],
          label: app.name,
          icon: app.icon,
          href: `/a/${app.id}`,
        },
      ],
    })),
  };
}

function replyJson(res, obj) {
  // Public layout with no user data in it, fetched cross-origin by the client.
  reply(res, 200, JSON.stringify(obj), "application/json", { "access-control-allow-origin": "*" });
}

function page(app) {
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${app.name}</title></head>
<body style="margin:0;font:14px system-ui;background:#222;color:#eee"><div id="root"></div>
<script>window.__APP__ = ${JSON.stringify(app).replaceAll("</", "<\\/")};</script>
<script src="/apps/${app.id}.bundle?platform=web&dev=true&hot=false"></script>
</body></html>`;
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on("data", (c) => chunks.push(c));
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    req.on("error", reject);
  });
}

const enhanceMiddleware = (metroMiddleware) => async (req, res, next) => {
  try {
    const url = new URL(req.url ?? "/", "http://localhost");
    const pathname = url.pathname;

    if (pathname === "/healthz") return reply(res, 200, "ok");
    if (pathname === "/config.json") return replyJson(res, config());
    if (pathname === "/hosting/discovery") return reply(res, 200, discovery(), "application/xml");
    // An app's endpoint. /app/launch posts the token form here; the page itself is the app.
    const app = APPS.find((a) => pathname === `/${a.id}`);
    if (app) {
      if (req.method === "POST") await readBody(req);
      return reply(res, 200, page(app), "text/html; charset=utf-8");
    }
  } catch (err) {
    return reply(res, 500, String(err?.stack ?? err));
  }
  // Everything else (bundles, assets, status) is Metro's.
  return metroMiddleware(req, res, next);
};

// getDefaultConfig is async: merge into its result, don't mutate the promise.
module.exports = (async () =>
  mergeConfig(await getDefaultConfig(__dirname), {
    server: { port: PORT, enhanceMiddleware },
  }))();
