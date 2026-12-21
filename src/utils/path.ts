/**
 * The folder holding `path` ("/" for a top-level item). Moved unchanged from
 * the deleted src/queries/keys.ts -- it is a path helper, not a query key.
 */
export function parentPath(path: string) {
    const parent = path.replace(/\/+$/, '').split('/').slice(0, -1).join('/');
    return parent || '/';
}

/** `a/b` with the slashes collapsed. */
export const joinPath = (a: string, b: string) => `${a}/${b}`.replace(/\/+/g, '/');
