const fs = require("node:fs");
const path = require("node:path");

const { getDefaultConfig } = require("expo/metro-config");
const { withUniwindConfig } = require("uniwind/metro"); // make sure this import exists

/** @type {import('expo/metro-config').MetroConfig} */
const config = getDefaultConfig(__dirname);

// @excalidraw/excalidraw exports its stylesheet only under `development` and
// `production` conditions:
//
//   "./index.css": { "development": "./dist/dev/index.css",
//                    "production":  "./dist/prod/index.css" }
//
// with no `default`. Vite applies those conditions, which is why upstream's
// web-app-excalidraw can just `import '@excalidraw/excalidraw/index.css'`;
// Metro does not, so the specifier is unresolvable and the stylesheet used to
// be kept as a 142 KB copy in the repo. An absolute path sidesteps the
// exports map, which is all that stands in the way.
//
// The copy that path points at is not quite upstream's, though. Its four
// Assistant `@font-face` blocks load `./fonts/...` relative urls, which
// Expo's CSS transform refuses -- and because the sheet is one 144 KB line,
// each refusal prints the whole line as a code frame: four ~280 KB warnings
// on every cold transform. Those faces are dead anyway: Metro does not
// rewrite url() in an imported sheet, so they resolve beside the bundle, and
// ExcalidrawCanvas redeclares Assistant at runtime against the mirrored
// assets. So the generated copy drops every `@font-face` block with a
// relative url() and keeps the rest untouched -- the remaining urls are
// data: URIs, which the transform supports. Like theme.css it is generated
// here on every start, never committed, so an upstream version bump needs
// nothing done.
const excalidrawCssUpstream = path.join(
  path.dirname(require.resolve("@excalidraw/excalidraw")),
  "index.css",
);
const excalidrawCss = path.resolve(__dirname, "public/excalidraw-index.css");
{
  const generated = fs.readFileSync(excalidrawCssUpstream, "utf8").replace(
    /@font-face\s*\{[^}]*\}/g,
    (block) => (/url\(\s*['"]?\.\//.test(block) ? "" : block),
  );
  if (
    !fs.existsSync(excalidrawCss) ||
    fs.readFileSync(excalidrawCss, "utf8") !== generated
  ) {
    fs.mkdirSync(path.dirname(excalidrawCss), { recursive: true });
    fs.writeFileSync(excalidrawCss, generated);
  }
}

// Metro reads tsconfig `paths` only at startup and only via the tsconfigPaths
// experiment; declaring the aliases here makes the resolution explicit and
// independent of that. Keep in sync with tsconfig.json's `paths`.
config.resolver.alias = {
  ...(config.resolver.alias ?? {}),
  "@": path.resolve(__dirname, "src"),
  "@modules": path.resolve(__dirname, "modules"),
  // Internal extension apps, each its own workspace package under packages/extension-<name>.
  "@plaatfm": path.resolve(__dirname, "packages"),
};

// The GTK shell draws the chrome itself in an Adwaita HeaderBar, so its bundle
// takes `*.gtk.tsx` where one exists and the normal web file everywhere else.
// Not a Metro platform: `expo export` only knows ios/android/web, and a real
// platform would stop `.web.tsx` resolving. uniwind chains
// `config.resolver.resolveRequest`, so this has to be set before it wraps.
// expo-sqlite's web build loads SQLite as a .wasm asset.
config.resolver.assetExts = [...config.resolver.assetExts, "wasm"];

// WatermelonDB's SQLiteAdapter runs its JS driver on web (the one it uses
// under Node). That driver opens SQLite through sqlite-node/Database.js, which
// wraps better-sqlite3; on web it gets the same class backed by expo-sqlite.
const watermelonSqliteDriver = path.join("adapters", "sqlite", "sqlite-node", "DatabaseDriver.js");
const webSqliteDatabase = path.resolve(__dirname, "src/database/sqlite-web/Database.web.ts");

config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (moduleName === "@excalidraw/excalidraw/index.css") {
    return { type: "sourceFile", filePath: excalidrawCss };
  }

  if (
    platform === "web" &&
    moduleName === "./Database" &&
    context.originModulePath.endsWith(watermelonSqliteDriver)
  ) {
    return { type: "sourceFile", filePath: webSqliteDatabase };
  }

  if (process.env.PLAAT_FM_GTK === "1") {
    const gtk = (() => {
      try {
        return context.resolveRequest(context, moduleName, "gtk");
      } catch {
        return null;
      }
    })();

    if (gtk?.type === "sourceFile" && /\.gtk\.[jt]sx?$/.test(gtk.filePath)) return gtk;
  }

  return context.resolveRequest(context, moduleName, platform);
};

// Chrome DevTools automatic workspace: on a localhost origin Chrome asks for
// this file and offers to connect the folder it names under Sources >
// Workspace, so edits made in the Sources tab are saved to disk (and Metro then
// hot-reloads them). The UUID only has to stay the same across restarts, so
// Chrome remembers the folder permission. Served by the dev server only, never
// exported. https://localhost:18000 reaches it too: the proxy's `/` route sends
// every unclaimed path, this one included, to Metro.
const DEVTOOLS_WORKSPACE = "/.well-known/appspecific/com.chrome.devtools.json";
const DEVTOOLS_WORKSPACE_UUID = "2cf08d1f-cafe-4028-8054-e0fd8d3ea1ca";

const enhanceMiddleware = config.server?.enhanceMiddleware;
config.server = {
  ...config.server,
  enhanceMiddleware: (metroMiddleware, metroServer) => {
    const handler = enhanceMiddleware
      ? enhanceMiddleware(metroMiddleware, metroServer)
      : metroMiddleware;

    return (req, res, next) => {
      // expo-sqlite's web build blocks on SharedArrayBuffer, which needs a
      // cross-origin isolated page. `credentialless` rather than
      // `require-corp`, so cross-origin scripts without CORP headers (the
      // Cast SDK) still load, just without cookies.
      res.setHeader("Cross-Origin-Opener-Policy", "same-origin");
      res.setHeader("Cross-Origin-Embedder-Policy", "credentialless");

      if (req.url?.split("?")[0] === DEVTOOLS_WORKSPACE) {
        res.setHeader("Content-Type", "application/json");
        res.end(
          JSON.stringify({ workspace: { root: __dirname, uuid: DEVTOOLS_WORKSPACE_UUID } }),
        );
        return;
      }

      return handler(req, res, next);
    };
  },
};

// Apply uniwind modifications before exporting
const uniwindConfig = withUniwindConfig(config, {
  // relative path to your global.css file
  cssEntryFile: "./packages/ui/global.css",
  // optional: path to typings
  dtsFile: "./packages/ui/uniwind.d.ts",
});

/**
 * public/theme.css: the same stylesheet, written out for a framed app to
 * inject, so its widgets are drawn with the host's own tokens and utilities
 * rather than a copy of them that drifts. The light and dark rules come with
 * it, so the app follows the host's theme.
 *
 * Tailwind is resolved through uniwind, which compiles the same entry for the
 * bundle and already depends on it.
 */
async function writeThemeCss() {
  const uniwind = require.resolve("uniwind/metro");
  const { compile } = require(require.resolve("@tailwindcss/node", { paths: [uniwind] }));
  const { Scanner } = require(require.resolve("@tailwindcss/oxide", { paths: [uniwind] }));

  const entry = path.resolve(__dirname, "packages/ui/global.css");
  const compiler = await compile(fs.readFileSync(entry, "utf8"), {
    base: path.dirname(entry),
    onDependency() {},
  });

  const scanner = new Scanner({
    sources: [
      { base: path.resolve(__dirname, "src"), pattern: "**/*", negated: false },
      { base: path.resolve(__dirname, "packages"), pattern: "**/*", negated: false },
    ],
  });

  const css = compiler.build(scanner.scan());
  fs.mkdirSync(path.resolve(__dirname, "public"), { recursive: true });
  fs.writeFileSync(path.resolve(__dirname, "public/theme.css"), forGuests(css));
  console.log(`theme.css: ${css.length} bytes`);
}

/**
 * The sheet a framed app injects.
 *
 * `@layer base` is Tailwind's preflight -- it resets margin, padding and
 * `border: 0 solid` on every element. The app has its own, so ours would only
 * clobber it: borders vanish and spacing shifts. Dropped.
 *
 * `@layer theme` holds the tokens, and an unlayered rule beats a layered one
 * whatever the order. The app declares its own `:root` tokens unlayered, so
 * layered ones from here would never win and it would keep its own palette.
 * Unwrapping puts both on equal terms, and the injected sheet goes in last.
 */
function forGuests(css) {
  return unwrapLayer(dropLayer(css, "base"), "theme");
}

/**
 * `@layer <name> {`, in any spelling CSS allows: any whitespace, and a dotted
 * sub-layer. Never the statement form (`@layer a, b;`) -- that declares order
 * and has no block, and the required brace is what rules it out.
 */
const layerBlock = (name) => new RegExp(`@layer\\s+${name}(?:\\.[\\w-]+)*\\s*\\{`, "g");

/**
 * The index just past the brace closing the one opened at `start`. Strings and
 * comments are skipped, so a brace inside `content: "}"` does not end a block
 * early and leave the sheet truncated.
 */
function closingBrace(css, start) {
  let depth = 1;

  for (let i = start; i < css.length; i += 1) {
    const c = css[i];

    if (c === "/" && css[i + 1] === "*") {
      const close = css.indexOf("*/", i + 2);
      if (close === -1) return -1;
      i = close + 1;
    } else if (c === '"' || c === "'") {
      const close = endOfString(css, i);
      if (close === -1) return -1;
      i = close;
    } else if (c === "{") {
      depth += 1;
    } else if (c === "}") {
      depth -= 1;
      if (depth === 0) return i + 1;
    }
  }

  return -1;
}

function endOfString(css, start) {
  for (let i = start + 1; i < css.length; i += 1) {
    if (css[i] === "\\") i += 1;
    else if (css[i] === css[start]) return i;
  }
  return -1;
}

/** Every block of this layer, gone. Preflight is the app's, not ours. */
function dropLayer(css, name) {
  return rewriteLayer(css, name, () => "");
}

/** Every block of this layer, minus its wrapper: its rules end up unlayered. */
function unwrapLayer(css, name) {
  return rewriteLayer(css, name, (body) => body);
}

/** An unbalanced block means the shape changed; leave the sheet alone. */
function rewriteLayer(css, name, replace) {
  let out = css;
  let from = 0;

  for (;;) {
    const pattern = layerBlock(name);
    pattern.lastIndex = from;

    const match = pattern.exec(out);
    if (!match) return out;

    const bodyStart = match.index + match[0].length;
    const end = closingBrace(out, bodyStart);
    if (end === -1) return out;

    const body = replace(out.slice(bodyStart, end - 1));
    out = out.slice(0, match.index) + body + out.slice(end);
    from = match.index + body.length;
  }
}

module.exports = writeThemeCss().then(() => uniwindConfig);
