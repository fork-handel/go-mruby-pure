import {withObservables} from '@nozbe/watermelondb/react';
import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {isEnabled, menuArgs} from '@/extensions/menuItem';
import {useExtensionPoint} from '@/extensions/points';
import {useFileClaims} from '@/hooks/apps';
import {fetchResourcesByPath} from '@plaatfm/core/commands/remote/resource';
import {useServerUrl} from '@plaatfm/core/context/server';
import {observeResourcesByParentPath} from '@plaatfm/core/queries/servers/resource';
import {confirm, prompt} from '@plaatfm/core/utils/dialogs_store';
import {defaultAppFor} from '@plaatfm/core/utils/file_claims';
import {folderHref, navigateToPath} from '@plaatfm/core/utils/navigation';
import {resourceModelToResource} from '@plaatfm/core/utils/resources';
import {APP_PREVIEW_TOOLBAR_ACTIONS} from '@plaatfm/extension-system/extension-points';
import {useExtensionBus} from '@plaatfm/extension-system/bus';

import type {ReactNode} from 'react';
import type {Database} from '@nozbe/watermelondb';
import type {Space} from '@plaatfm/core/client/domain';
import type {Resource} from '@plaatfm/core/client/rest/webdav';
import type ResourceModel from '@plaatfm/core/database/models/server/resource';
import type {AppTopBarAction} from '@plaatfm/core/types/components/app_top_bar';
import type {PreviewHandlerChrome} from '@plaatfm/extension-system';
import type {MenuSelection} from '@plaatfm/extension-system/menuItem';

/** What a file screen is given: the drive, the file's path in it, and the folder it is listed in. */
export type FileScreenProps = {
    drive: Space & {driveAlias?: string; id: string};
    driveId: string;
    path: string;
    folder: string;
};

/** Observes the file's folder, which is where the file itself is read from. */
export const withFolderResources = withObservables(
    ['driveId', 'folder'],
    ({database, driveId, folder}: {database: Database; driveId: string; folder: string}) => ({
        resourceModels: observeResourcesByParentPath(database, driveId, folder),
    }),
);

/** Loads the file's folder, so the file (and its neighbours) are in the database. */
export function useFolderResources({
    drive,
    folder,
    resourceModels,
}: Pick<FileScreenProps, 'drive' | 'folder'> & {resourceModels: ResourceModel[]}) {
    const serverUrl = useServerUrl();
    const [isLoading, setIsLoading] = useState(!resourceModels.length);
    const [error, setError] = useState<unknown>();

    const load = useCallback(async () => {
        const result = await fetchResourcesByPath(serverUrl, drive.id, folder);
        setError('error' in result ? result.error : undefined);
    }, [drive.id, folder, serverUrl]);

    useEffect(() => {
        let cancelled = false;
        if (!resourceModels.length) setIsLoading(true);
        load().finally(() => {
            if (!cancelled) setIsLoading(false);
        });
        return () => {
            cancelled = true;
        };
    }, [load]);

    const resources = useMemo(() => resourceModels.map(resourceModelToResource), [resourceModels]);
    return {resources, isLoading, error};
}

/** The app a file opens with: its default claim, by mime type / extension. */
export function useFileClaim(resource?: Resource) {
    const claims = useFileClaims();
    return useMemo(() => (resource ? defaultAppFor(claims, resource) : undefined), [claims, resource]);
}

/**
 * The header a file screen shows around its app: the app's own actions and close guard (registered through
 * `setChrome`), plus the actions contributed at `app.preview.toolbar-actions` for `actionResource`.
 * `appWrapperProps` is what `AppWrapper` is given; `tools` is its fallback when the app brings none.
 */
export function useFileChrome({
    drive,
    path,
    resourceId,
    actionResource,
}: Pick<FileScreenProps, 'drive' | 'path'> & {resourceId?: string; actionResource?: Resource}) {
    const serverUrl = useServerUrl();
    const {menuItem: toolbarActions} = useExtensionPoint(APP_PREVIEW_TOOLBAR_ACTIONS);
    const {request} = useExtensionBus();
    const [handlerChrome, setChrome] = useState<PreviewHandlerChrome>({});
    useEffect(() => {
        setChrome({});
    }, [resourceId]);

    const closeToFolder = useCallback(() => {
        const href = folderHref(drive.driveAlias, path);
        if (href) navigateToPath(href);
    }, [drive.driveAlias, path]);

    /**
     * `toolbarActions` is a fresh array on every extension-store emission, and the screen is itself
     * subscribed to that store (AppWrapper registers the header into it). Keying the memo on the actions'
     * contents rather than the array keeps `mainActions` stable across those emissions: a dependency that
     * changes on every render re-registers the header forever, which is React's "Maximum update depth
     * exceeded".
     */
    const toolbarActionsRef = useRef(toolbarActions);
    toolbarActionsRef.current = toolbarActions;
    const toolbarKey = toolbarActions.map((action) => action.id).join('\u0000');

    const ctx = useMemo<MenuSelection | undefined>(
        () =>
            actionResource
                ? {
                      serverUrl,
                      driveId: drive.id,
                      path: actionResource.path,
                      resources: [actionResource],
                      drive,
                      navigate: navigateToPath,
                      prompt,
                      confirm,
                  }
                : undefined,
        [actionResource, drive, serverUrl],
    );

    const mainActions = useMemo<AppTopBarAction[]>(() => {
        if (!ctx) return [];
        return toolbarActionsRef.current
            .filter((item) => isEnabled(item, ctx))
            .sort((a, b) => (a.priority ?? 100) - (b.priority ?? 100))
            .map((action) => ({
                id: action.id,
                label: action.label,
                icon: action.icon ?? 'dot',
                onPress: () => void request(action.action, menuArgs(action, ctx)),
            }));
    }, [ctx, toolbarKey, request]);

    const appWrapperProps = (tools?: ReactNode) => ({
        mainActions: [...mainActions, ...((handlerChrome.mainActions ?? []) as unknown as AppTopBarAction[])],
        menuActions: (handlerChrome.menuActions ?? []) as unknown as AppTopBarAction[],
        onClose: handlerChrome.onCloseRequest ? () => void handlerChrome.onCloseRequest?.() : undefined,
        closeHref: handlerChrome.onCloseRequest ? undefined : folderHref(drive.driveAlias, path),
        tools: handlerChrome.tools ?? tools,
    });

    return {setChrome, closeToFolder, appWrapperProps};
}
