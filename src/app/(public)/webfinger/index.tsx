import {Redirect, useLocalSearchParams} from 'expo-router';

/**
 * Ported from web-app-webfinger/src/index.ts's `webfinger-root` route. That
 * route is `authContext: 'anonymous'`; `/webfinger/resolve` is the one that
 * needs an IdP session. So this redirect lives outside `(logged_in)` while
 * resolve stays inside it. Params are forwarded so the resolver keeps what the
 * deep link carried.
 */
export default function Webfinger() {
    const params = useLocalSearchParams();
    return <Redirect href={{pathname: '/webfinger/resolve', params}} />;
}
