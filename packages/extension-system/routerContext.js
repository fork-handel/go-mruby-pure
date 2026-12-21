// Expo-router builds its tree from one `require.context`, which is why a route
// used to need a shim under src/app. This merges a second context over it:
// each extension's `routes/**` is mounted inside the `(logged_in)/(home)` groups,
// so `packages/extension-files/routes/files/trash/overview.tsx` serves
// /files/trash/overview and renders inside the app shell.
//
// Both patterns are inline literals because Metro static-analyses the call.
// index.js hands the result to <ExpoRoot context={ctx}>.
const appCtx = require.context(
  "../app",
  true,
  /^(?:\.\/)(?!(?:(?:(?:.*\+api)|(?:\+middleware)|(?:\+(html|native-intent))))\.[tj]sx?$).*(?:\.android|\.ios|\.native)?\.[tj]sx?$/,
);
const extensionCtx = require.context("../extensions", true, /^\.\/[^/]+\/routes\/.*\.[tj]sx?$/);

const loaders = new Map();
for (const key of appCtx.keys()) loaders.set(key, () => appCtx(key));
for (const key of extensionCtx.keys()) {
  loaders.set(`./(logged_in)/(home)/${key.replace(/^\.\/[^/]+\/routes\//, "")}`, () => extensionCtx(key));
}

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
