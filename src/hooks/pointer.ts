import {useEffect, useState} from 'react';
import {Platform} from 'react-native';

const query = '(pointer: coarse)';

function isCoarse() {
    if (Platform.OS !== 'web') return true;
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia(query).matches;
}

/**
 * True on touch/coarse pointers (and all native platforms).
 *
 * The media query is an external event source, subscribed to the way
 * mattermost-mobile subscribes to its own (`app/hooks/device.ts`): state plus
 * an effect that adds and removes the listener. `useSyncExternalStore` is not
 * used here; the conformance gate keeps it to the documented wrappers.
 */
export function useIsCoarsePointer() {
    const [coarse, setCoarse] = useState(isCoarse);

    useEffect(() => {
        if (Platform.OS !== 'web' || typeof window === 'undefined' || !window.matchMedia) return;
        const mql = window.matchMedia(query);
        const onChange = () => setCoarse(mql.matches);
        mql.addEventListener('change', onChange);
        return () => mql.removeEventListener('change', onChange);
    }, []);

    return coarse;
}
