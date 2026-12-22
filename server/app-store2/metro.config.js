// StoreTwo: a regular app host. Deployed like the WOPI hosts -- a backend of
// the collaboration service, launched through /app/launch, which POSTs the
// token form (access_token, access_token_ttl) to this app's URL -- but there
// is no file behind the token.
//
// A Deno + Metro project: this config IS the server. `deno task serve` runs
// Metro, which bundles each app in apps/; enhanceMiddleware serves the routes below in
// front of Metro's own middleware.

// Expo's Metro config is the base, so Expo Router's routes (src/app) build under our middleware.
const { getDefaultConfig } = require("expo/metro-config");

const PORT = Number(process.env.PORT ?? "9102");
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

function replyJson(res, obj) {
  // Public layout with no user data in it, fetched cross-origin by the client.
  reply(res, 200, typeof obj === "string" ? obj : JSON.stringify(obj), "application/json", { "access-control-allow-origin": "*" });
}

// What the host says to the token: the WOPI call it was issued for, as the editors make theirs. The WOPI
// host is OpenCloud behind Caddy's dev root: DENO_CERT points at server/docker/caddy-root.crt.
async function hostStatus(src, token) {
  const url = new URL(src);
  url.searchParams.append("access_token", token);
  try {
    return (await fetch(url)).status;
  } catch {
    return 0;
  }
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
    if (pathname === "/config.json") return replyJson(res, CONFIG);
    if (pathname === "/hosting/discovery") return reply(res, 200, discovery(), "application/xml");
    // An app's endpoint. Like Collabora's, it is only for a launch that carries a token: /app/launch posts the
    // token form here with WOPISrc in the query, and the host has to accept the token before the app is served.
    if (APPS.some((a) => pathname === `/${a.id}`)) {
      if (req.method !== "POST") return reply(res, 401, "Not authorized: no access token. Open this app from the host app.");
      const form = new URLSearchParams(await readBody(req));
      const token = form.get("access_token") ?? "";
      const src = url.searchParams.get("WOPISrc") ?? "";
      if (!src || !token) return reply(res, 401, "Not authorized: no WOPISrc/access_token. Open this app from the host app.");
      const status = await hostStatus(src, token);
      if (status === 401 || status === 403) return reply(res, 401, `Not authorized: the host refused the access token (${status}).`);
      // The token has no file behind it, so a token the host accepts answers "no such file".
      if (status !== 200 && status !== 404) return reply(res, 502, `The host could not check the access token: ${status}.`);
      req.method = "GET";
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
