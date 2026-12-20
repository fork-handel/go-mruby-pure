import type {World} from '@cucumber/cucumber';

/**
 * Everything is referenced by a human-readable test id — the name
 * exactly as written in the UI, e.g. `testID("Sign in")`.
 * `testID(...)` returns a target; `testID(...).toString()` is the
 * id string itself, used inline wherever a string is needed,
 * e.g. `snapshot.includes(testID("Sign in").toString())`.
 * This module is device-agnostic: each platform adapter
 * (web/android/ios) resolves the id to its own native handle.
 */
export type Target = {
    toString(): string;
};

export function testID(id: string): Target {
    return {
        toString: () => id,
    };
}

/** Reject if `cb` has not settled within `ms`. */
export async function timeout<T>(ms: number, cb: () => Promise<T> | T): Promise<T> {
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
        return await Promise.race([
            cb(),
            new Promise<never>((_, reject) => {
                timer = setTimeout(() => reject(new Error(`Timed out after ${ms}ms`)), ms);
            }),
        ]);
    } catch (error) {
        throw new Error(
            `timeout(${ms}, ${cb.toString().replace(/\s+/g, ' ').trim()}) failed: ${error instanceof Error ? error.message : String(error)}`,
            {cause: error},
        );
    } finally {
        clearTimeout(timer);
    }
}

/** Poll `check` every `interval` ms until it returns a truthy value,
 *  which is returned. Bound it with `timeout`. */
export async function debounceUntil<T>(
    check: () => Promise<T | undefined | false> | T | undefined | false,
    interval: number,
): Promise<T> {
    for (;;) {
        const result = await check();
        if (result) return result;
        await new Promise<void>((r) => setTimeout(r, interval));
    }
}

export interface Ui {
    click(target: Target): Promise<void>;
    doubleClick(target: Target): Promise<void>;
    tap(target: Target): Promise<void>;
    fill(target: Target, text: string): Promise<void>;
    press(key: string): Promise<void>;
    /** A secondary window/tab, addressed by the same commands and test ids. */
    getTab(name: string): Promise<Ui | undefined>;
    /** Close this tab/session (only valid on a Ui returned by `getTab`). */
    closeTab(): Promise<void>;
    shown(target: Target): Promise<boolean>;
    /** Upload a local file through the chooser opened by `target` (a file
     *  input, or a button that opens one). Path is local to the browser. */
    upload(target: Target, filePath: string): Promise<void>;
    reload(): Promise<void>;
    /** Load an app path in the browser (fresh navigation, not SPA clicks). */
    navigate(path: string): Promise<void>;
}

export interface E2EWorld extends World, Ui {}
