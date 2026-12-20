import {useMemo, useState} from 'react';
import {distinctUntilChanged} from 'rxjs/operators';

import type {Resource} from '@/api/rest/webdav';
import useDidMount from '@/hooks/useDidMount';
import {
    observeApps,
    getAppsState,
    extensionOf,
    type AppsState,
    type ApplicationFileExtension,
} from '@/store/apps_store';

export function useApps(): AppsState {
    const [state, setState] = useState<AppsState>(getAppsState);

    useDidMount(() => {
        const sub = observeApps().pipe(distinctUntilChanged()).subscribe(setState);
        return () => sub.unsubscribe();
    });

    return state;
}

/** `useFileActionsCreateNewFile.ts:43` — the claims + New can create. */
export function useCreatableExtensions() {
    const {fileExtensions} = useApps();
    return useMemo(
        () =>
            fileExtensions.filter((e) => !!e.newFileMenu).sort((a, b) => Number(b.hasPriority) - Number(a.hasPriority)),
        [fileExtensions],
    );
}

/** The claim whose icon the file list should use for `resource`, if any. */
export function useIconClaim(resource: Resource) {
    const {fileExtensions} = useApps();
    return useMemo(
        () =>
            fileExtensions.find(
                (claim) =>
                    (claim.type ?? 'file') === resource.type &&
                    !!claim.icon &&
                    (claim.extension
                        ? claim.extension.toLowerCase() === extensionOf(resource.name)
                        : !!claim.mimeType && claim.mimeType.toLowerCase() === resource.mime?.toLowerCase()),
            ) as ApplicationFileExtension | undefined,
        [fileExtensions, resource.name, resource.mime, resource.type],
    );
}
