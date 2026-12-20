/**
 * Equality for store subscriptions: top-level fields compared with
 * `Object.is`, nested values by identity -- which is what immutable store
 * writes make meaningful (a new array is a new value).
 *
 * This is the whole-state form of mattermost-mobile's hook pattern
 * (`app/hooks/teams_loading.ts`: select a slice, `distinctUntilChanged`,
 * then `setState`). A hook that returns the whole state can still skip
 * re-renders for writes that changed nothing it returns.
 */
export function shallowEqual<T>(a: T, b: T): boolean {
    if (Object.is(a, b)) return true;
    if (typeof a !== 'object' || a === null || typeof b !== 'object' || b === null) return false;

    const aKeys = Object.keys(a);
    const bKeys = Object.keys(b);
    if (aKeys.length !== bKeys.length) return false;

    return aKeys.every((key) => Object.is((a as Record<string, unknown>)[key], (b as Record<string, unknown>)[key]));
}
