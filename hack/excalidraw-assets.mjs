// Excalidraw lazy-loads its fonts, locales and lib data at runtime. With no
// `EXCALIDRAW_ASSET_PATH` it builds `https://esm.sh/@excalidraw/excalidraw@<v>/
// dist/prod/` as the base -- a third-party request the deployment's CSP
// (`font-src 'self'`) refuses, so handwriting fonts work in dev and fail in
// production.
//
// Upstream mirrors the same three directories into its own dist with
// viteStaticCopy. This is that, for a Metro build: 16 MB of assets that are
// generated, never committed.
import { cp, mkdir, rm } from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";

const require = createRequire(import.meta.url);
// `main` resolves inside dist/prod, and the package's `exports` hides its
// package.json, so the entry's own directory is the way back to it.
const prod = path.dirname(require.resolve("@excalidraw/excalidraw"));
const out = path.join(process.cwd(), "public", "excalidraw-assets");

await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });
for (const dir of ["fonts", "locales", "data"]) {
  await cp(path.join(prod, dir), path.join(out, dir), { recursive: true });
}
console.log(`excalidraw assets -> ${path.relative(process.cwd(), out)}`);
