import {useMemo, useSyncExternalStore} from 'react';
import {useServerUrl} from '@plaatfm/core/context/server';
import {
    getExtensionPointById,
    payload,
    registered,
    useRegistered,
    type Payloads,
    type PointId,
    type PointType,
} from '@plaatfm/extension-system/extension-points';
import {isVisible} from '@plaatfm/extension-system/visibility';
import {getAbilitiesState, getAbilitiesSubject} from '@plaatfm/core/store/abilities_store';
import {getNavigation, observeRoute} from '@plaatfm/core/store/route_store';
import {getVaultRoot, isVaultUnlocked, subject as vaultSubject} from '@plaatfm/core/store/vault_store';

/** What an extension's `isVisible` rule reads under `app`: where the user is, the vault, what they may do. */
export const getAppContext = (serverUrl?: string) => ({
    navigation: getNavigation(),
    vault: {unlocked: isVaultUnlocked(), root: getVaultRoot()},
    abilities: getAbilitiesState(serverUrl),
});

const subscribeApp = (serverUrl: string) => (onChange: () => void) => {
    const subs = [
        observeRoute().subscribe(onChange),
        getAbilitiesSubject(serverUrl).subscribe(onChange),
        vaultSubject.subscribe(onChange),
    ];
    return () => subs.forEach((sub) => sub.unsubscribe());
};

type At<I extends PointId> = {[K in PointType<I>]: Payloads[K][]};

const shape = <I extends PointId>(id: I, extensions: readonly {id: string}[]) =>
    ({
        [getExtensionPointById(id)!.extensionType]: extensions.map((e) => payload(id, e as never)),
    }) as At<I>;

/**
 * What is registered at a point and visible right now, keyed by the point's own
 * extension type: `const {action} = useExtensionPoint(GLOBAL_FILES_CONTEXT_ACTIONS)`.
 */
export function useExtensionPoint<I extends PointId>(id: I) {
    const serverUrl = useServerUrl();
    const here = useRegistered(id);
    const subscribe = useMemo(() => subscribeApp(serverUrl), [serverUrl]);

    // What is subscribed to is the rules' verdict, not the state behind it: this
    // hook runs once per row, and snapshotting the store tree there allocated all
    // of it on every write. A point whose extensions carry no rule reads nothing.
    const passing = useSyncExternalStore(subscribe, () => {
        const app = getAppContext(serverUrl);
        return here
            .filter((e) => isVisible(e, {app}))
            .map((e) => e.id)
            .join('\u0000');
    });

    return useMemo(() => {
        const visible = new Set(passing ? passing.split('\u0000') : []);
        return shape(
            id,
            here.filter((e) => visible.has(e.id)),
        );
    }, [id, here, passing]);
}

/** The same, for code that is not a component. */
export function extensionPoint<I extends PointId>(id: I, serverUrl?: string) {
    const app = getAppContext(serverUrl);
    return shape(
        id,
        registered(id).filter((e) => isVisible(e, {app})),
    );
}
