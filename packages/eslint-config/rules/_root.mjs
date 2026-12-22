// The repo root, found from this file rather than from where eslint was started,
// so a rule scoped to `packages/core/...` still matches when a package is linted
// from inside its own directory.
import path from "node:path";
import { fileURLToPath } from "node:url";

export const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
