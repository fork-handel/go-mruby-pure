import {useLocalSearchParams} from 'expo-router';

/**
 * Decode route params written by `propsToParams` (`src/utils/route_params.ts`).
 *
 * Ported from mattermost-mobile's `app/hooks/props_from_params.ts`: params are
 * JSON on the wire, so the read side parses them back to their original type.
 * Params that were not JSON-encoded (path segments, hand-built query strings,
 * external deep links) stay the raw string -- mattermost's `safeParseJSON`
 * semantics. It deliberately does not use `@/utils/helpers#safeParseJSON`,
 * which turns invalid JSON into `undefined` because it hydrates database
 * columns.
 */
export function usePropsFromParams<T>(): T {
    const params = useLocalSearchParams();

    const props = {} as T;
    Object.keys(params).forEach((key) => {
        const value = params[key];
        if (typeof value !== 'string') {
            (props as Record<string, unknown>)[key] = value;
            return;
        }
        try {
            (props as Record<string, unknown>)[key] = JSON.parse(value);
        } catch {
            (props as Record<string, unknown>)[key] = value;
        }
    });

    return props;
}
