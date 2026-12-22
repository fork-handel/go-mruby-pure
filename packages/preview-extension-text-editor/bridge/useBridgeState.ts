import {useCallback, useMemo, useRef, useSyncExternalStore} from 'react';
import type {BridgeStateValues} from '@plaatfm/preview-extension-text-editor/bridge/statePublisher';

/**
 * What the toolbar reads.
 *
 * The editor publishes one merged object -- every bridge's `extendEditorState`
 * -- and this follows it. tentap does the same over its wire protocol with
 * `useSyncExternalStore`; here the object arrives through the DOM component's
 * async callback, which is the only way out of a WebView on native.
 */
export type BridgeStateStore = {
    /** Handed to the DOM component as its `onStateUpdate` native action. */
    publish: (state: BridgeStateValues) => void;
    subscribe: (onChange: () => void) => () => void;
    getSnapshot: () => BridgeStateValues;
};

export function createBridgeStateStore(): BridgeStateStore {
    let state: BridgeStateValues = {};
    const listeners = new Set<() => void>();
    return {
        publish(next) {
            state = next;
            listeners.forEach((listener) => listener());
        },
        subscribe(onChange) {
            listeners.add(onChange);
            return () => listeners.delete(onChange);
        },
        getSnapshot: () => state,
    };
}

export function useBridgeStateStore() {
    const store = useMemo(createBridgeStateStore, []);
    // Expo requires a native action to be an async top-level prop, and the
    // identity has to be stable or the DOM component reloads on every render.
    const publish = useCallback(async (state: BridgeStateValues) => store.publish(state), [store]);
    return {store, publish};
}

export function useBridgeState(store: BridgeStateStore): BridgeStateValues {
    return useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot);
}

/** Reads one published value, typed by the caller. */
export function useBridgeValue<T>(store: BridgeStateStore, key: string): T | undefined {
    const state = useBridgeState(store);
    const last = useRef<T | undefined>(undefined);
    last.current = state[key] as T | undefined;
    return last.current;
}
