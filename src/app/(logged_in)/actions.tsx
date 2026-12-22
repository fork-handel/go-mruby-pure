import {type MenuSelection} from '@plaatfm/extension-system/menuItem';
import {isEnabled} from '@/extensions/menuItem';
import {withDatabase, withObservables} from '@nozbe/watermelondb/react';
import {useEffect, useMemo} from 'react';

import AdwStatusPage from '@plaatfm/ui/AdwStatusPage';
import GtkBox from '@plaatfm/ui/GtkBox';
import GtkLabel from '@plaatfm/ui/GtkLabel';
import GtkScrolledWindow from '@plaatfm/ui/GtkScrolledWindow';
import {fetchResourcesByPath} from '@plaatfm/core/commands/remote/resource';
import ContextActions from '@/screens/logged_in/files/ContextActions';
import {
    APP_FILES_WHITESPACE_CONTEXT_ACTIONS,
    GLOBAL_FILES_CONTEXT_ACTIONS,
} from '@plaatfm/extension-system/extension-points';
import {useExtensionPoint} from '@/extensions/points';
import {usePropsFromParams} from '@/hooks/props_from_params';
import {observeDrive, spaceFromDriveModel} from '@plaatfm/core/queries/servers/drive';
import {observeResourcesByParentPath} from '@plaatfm/core/queries/servers/resource';
import {confirm, prompt} from '@plaatfm/core/utils/dialogs_store';
import {useServerUrl} from '@plaatfm/core/context/server';
import {navigateToPath} from '@plaatfm/core/utils/navigation';
import {resourceModelToResource} from '@plaatfm/core/utils/resources';

import type {Database} from '@nozbe/watermelondb';
import type DriveModel from '@plaatfm/core/database/models/server/drive';
import type ResourceModel from '@plaatfm/core/database/models/server/resource';
import type {Resource} from '@plaatfm/core/client/rest/webdav';

/**
 * Presented as a formSheet from app/_layout.tsx — this is the file-list row's
 * long-press/context menu (web-pkg/src/components/FilesList/ContextActions.vue's
 * host, e.g. GenericSpace.vue's ResourceTable/ResourceTiles slot), just as a
 * dedicated route instead of an inline dropdown.
 */
type Props = {
    driveId: string;
    path: string;
    selectedIds: string[];
    resourceModels: ResourceModel[];
    driveModel?: DriveModel;
};

/** The sheet's title: the folder itself for the empty-area menu, else what is selected. */
function titleFor(selected: Resource[]) {
    if (selected.length === 0) return 'This folder';
    return selected.length === 1 ? selected[0].name : `${selected.length} items`;
}

export default function Actions() {
    const {driveId, path, ids} = usePropsFromParams<{
        driveId: string;
        path: string;
        ids: string;
    }>();

    const selectedIds = useMemo(() => (ids ?? '').split(',').filter(Boolean), [ids]);

    if (!driveId || !path) {
        return (
            <GtkBox className='flex-1'>
                <AdwStatusPage icon='circle-slash' compact title='No actions available.' />
            </GtkBox>
        );
    }

    return <ActionsForFolder driveId={driveId} path={path} selectedIds={selectedIds} />;
}

function ActionsForFolderInner({driveId, path, selectedIds, resourceModels, driveModel}: Props) {
    const serverUrl = useServerUrl();

    useEffect(() => {
        if (!serverUrl || !driveId) {
            return;
        }
        fetchResourcesByPath(serverUrl, driveId, path);
    }, [driveId, path, serverUrl]);

    const resources = useMemo(() => resourceModels.map(resourceModelToResource), [resourceModels]);
    const selected = useMemo(() => resources.filter((r) => selectedIds.includes(r.id)), [resources, selectedIds]);

    const context: MenuSelection = {
        serverUrl,
        driveId,
        path,
        resources: selected,
        // The space the folder belongs to, so space actions (rename, image,
        // duplicate, ...) can gate on its permissions. Same drive the space
        // routes resolve from the alias.
        drive: driveModel ? spaceFromDriveModel(driveModel) : undefined,
    };

    // Close first, then run: an action that prompts/confirms/navigates pushes
    // another route, and resolving back onto a dismissed sheet afterwards would
    // pop the wrong screen. `run` is wrapped here (ContextActions/ActionMenuItem
    // only close *after* `run()` resolves) to keep that ordering.
    // Nothing selected: the click landed on the folder's empty area (WhitespaceContextMenu.vue).
    const point = selected.length ? GLOBAL_FILES_CONTEXT_ACTIONS : APP_FILES_WHITESPACE_CONTEXT_ACTIONS;
    const {menuItem: fromPoint} = useExtensionPoint(point);
    const actions = fromPoint.filter((item) => isEnabled(item, context));

    return (
        <GtkBox className='flex-1'>
            <GtkLabel className='px-4 pb-1 pt-3'>{titleFor(selected)}</GtkLabel>
            <GtkScrolledWindow>
                {actions.length > 0 ? (
                    <ContextActions context={context} point={point} />
                ) : (
                    <AdwStatusPage icon='circle-slash' compact title='No actions available.' />
                )}
            </GtkScrolledWindow>
        </GtkBox>
    );
}

const enhance = withObservables(
    ['driveId', 'path'],
    ({database, driveId, path}: {database: Database; driveId: string; path: string}) => ({
        resourceModels: observeResourcesByParentPath(database, driveId, path),
        driveModel: observeDrive(database, driveId),
    }),
);

const ActionsForFolder = withDatabase(enhance(ActionsForFolderInner));
