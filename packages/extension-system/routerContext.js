// Expo-router builds its tree from one `require.context` over src/app.
// (Extension packages used to contribute a second context of routes/**
// merged into (logged_in)/(home); every handler route now lives in
// src/app itself — preview/admin/account/files/rclone-crypt — so the
// merge is gone and this is a thin re-export of the app context.)
//
// The pattern is an inline literal because Metro static-analyses the call.
// index.js hands the result to <ExpoRoot context={ctx}>.
const appCtx = require.context(
  "../../src/app",
  true,
  /^(?:\.\/)(?!(?:(?:(?:.*\+api)|(?:\+middleware)|(?:\+(html|native-intent))))\.[tj]sx?$).*(?:\.android|\.ios|\.native)?\.[tj]sx?$/,
);

const loaders = new Map();
for (const key of appCtx.keys()) loaders.set(key, () => appCtx(key));

export function ctx(key) {
  const load = loaders.get(key);
  if (!load) throw new Error(`no route module: ${key}`);
  return load();
}

// `resolve` and `id` are documented Unimplemented in expo-router's
// RequireContext; only `keys()` and the call signature are read.
ctx.keys = () => [...loaders.keys()];
ctx.resolve = (key) => key;
ctx.id = appCtx.id;
