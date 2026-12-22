import {watch, type Ref} from '@vue/reactivity';
import {useCallback, useMemo, useRef, useSyncExternalStore} from 'react';
import type {Resource} from '@plaatfm/core/client/rest/webdav';
import {useYjsSession, type YjsSession, type YjsSessionOptions} from '@plaatfm/preview-extension-text-editor/yjs/useYjsSession';

/**
 * React's half of the vendored session.
 *
 * useYjsSession.ts is upstream's file, unchanged, so what it returns is Vue
 * refs. A ref is just a subscribable box, which is exactly what
 * `useSyncExternalStore` wants -- so the bridge is `watch` as the subscribe
 * and `.value` as the snapshot, and nothing has to be re-implemented.
 */
export function useRefValue<T>(source: Ref<T>): T {
    const subscribe = useCallback(
        // @vue/reactivity's watch runs its callback synchronously on change --
        // no scheduler, which is what useSyncExternalStore needs. The handle it
        // returns stops the watcher, so it is the unsubscribe.
        (onChange: () => void) => watch(source, onChange),
        [source],
    );
    return useSyncExternalStore(
        subscribe,
        () => source.value,
        () => source.value,
    );
}

/**
 * Starts a session for `resource` and keeps it across renders. The options
 * are read through getters, so a re-render with a new resource or new content
 * reaches the live session without tearing it down -- which is what upstream
 * relies on: the caller mutates the resource after every save, and
 * re-creating on that would drop the Y.Doc and lose peer edits.
 */
export function useYjsSessionFor(options: Omit<YjsSessionOptions, 'resource'> & {resource: Resource}): YjsSession {
    const latest = useRef(options);
    latest.current = options;

    return useMemo(
        () =>
            useYjsSession({
                ...options,
                resource: () => latest.current.resource,
                currentContent: () => latest.current.currentContent as string,
            } as YjsSessionOptions),
        // One session per document: the room is keyed on the file id, and the
        // rest of the options are read through `latest` so a re-render never
        // tears the room down.
        [options.resource.fileId ?? options.resource.id],
    );
}
