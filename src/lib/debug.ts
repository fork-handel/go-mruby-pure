/**
 * The `debug` package's interface, minus the dependency: a namespaced logger
 * that is off until you name it.
 *
 *   localStorage.debug = "plaat:render"     one
 *   localStorage.debug = "plaat:*"          all of ours
 *   localStorage.debug = "*,-plaat:render"  all but one
 *
 * Native has no localStorage, so there it reads EXPO_PUBLIC_DEBUG, which Metro
 * inlines at build time. Reloading is what picks up a change, as it is for
 * `debug` itself.
 */
type Log = (...args: unknown[]) => void;

function patterns(): string[] {
    try {
        return (globalThis.localStorage?.debug || process.env.EXPO_PUBLIC_DEBUG || '').split(/[\s,]+/).filter(Boolean);
    } catch {
        return [];
    }
}

const matches = (pattern: string, name: string) =>
    new RegExp(
        `^${pattern
            .split('*')
            .map((p) => p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
            .join('.*?')}$`,
    ).test(name);

const enabled = (name: string) =>
    patterns().reduce<boolean>(
        (on, p) => (p.startsWith('-') ? (matches(p.slice(1), name) ? false : on) : matches(p, name) || on),
        false,
    );

/** One logger per namespace, resolved once -- reload to change what is on. */
export function debug(namespace: string): Log {
    if (!enabled(namespace)) return () => {};
    return (...args) => console.log(`${namespace}`, ...args);
}
