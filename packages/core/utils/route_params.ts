/**
 * Encode route params for expo-router.
 *
 * Ported from mattermost-mobile's `app/screens/navigation.ts` `propsToParams`.
 * Expo Router URI-decodes params more than once between push and
 * useLocalSearchParams, so any "%" in a value would be decoded. Escaping "%"
 * as a JSON unicode escape leaves nothing to decode.
 */
export function propsToParams(props: any): Record<string, string> {
    return Object.keys(props || {}).reduce(
        (params, key) => {
            params[key] = JSON.stringify(props[key])?.replace(/%/g, '\\u0025');
            return params;
        },
        {} as Record<string, string>,
    );
}
