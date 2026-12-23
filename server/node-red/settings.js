// Node-RED's Admin API (and the editor) accept a bearer token minted by app-store2's /nodered/session: an HS256 JWT
// (`sub` the OpenCloud username) signed with the secret both share. No user list: nobody signs in with a password.
const crypto = require("node:crypto");

const SECRET = process.env.NODE_RED_JWT_SECRET;
const b64u = (buffer) => Buffer.from(buffer).toString("base64url");

function verify(token) {
  const [head, body, signature] = String(token).split(".");
  if (!head || !body || !signature) return null;
  const expected = b64u(crypto.createHmac("sha256", SECRET).update(`${head}.${body}`).digest());
  if (expected.length !== signature.length || !crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(signature))) return null;
  if (JSON.parse(Buffer.from(head, "base64url")).alg !== "HS256") return null;
  const claims = JSON.parse(Buffer.from(body, "base64url"));
  if (typeof claims.exp !== "number" || claims.exp < Date.now() / 1000 || !claims.sub) return null;
  return claims;
}

module.exports = {
  flowFile: "flows.json",
  uiPort: process.env.PORT || 1880,
  adminAuth: {
    type: "credentials",
    users: [],
    tokens: async (token) => {
      const claims = verify(token);
      return claims ? { username: claims.sub, permissions: "*" } : null;
    },
  },
  functionGlobalContext: {},
  logging: { console: { level: "info", metrics: false, audit: false } },
};
