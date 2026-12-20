import {withDatabase, withObservables} from '@nozbe/watermelondb/react';
import {useEffect, useMemo} from 'react';

import AdwStatusPage from '@/components/adw/AdwStatusPage';
import GtkBox from '@/components/adw/GtkBox';
import GtkLabel from '@/components/adw/GtkLabel';
import GtkScrolledWindow from '@/components/adw/GtkScrolledWindow';
import {availableActions, type ActionContext} from '@/actions';
import {openWithActions} from '@/actions/files';
import {fetchResourcesByPath} from '@/actions/remote/resource';
import ContextActions from '@/extensions/files/components/ContextActions';
import {GLOBAL_FILES_CONTEXT_ACTIONS, useExtensionPoint} from '@/extension-system/extension-points';
import {usePropsFromParams} from '@/hooks/props_from_params';
import {observeDrive, spaceFromDriveModel} from '@/queries/servers/drive';
import {observeResourcesByParentPath} from '@/queries/servers/resource';
import {confirm, prompt} from '@/store/dialogs_store';
import {useServerUrl} from '@/context/server';
import {navigateBack, navigateToPath} from '@/utils/navigation';
import {resourceModelToResource} from '@/utils/resources';

import type {Database} from '@nozbe/watermelondb';
import type DriveModel from '@/database/models/server/drive';
import type ResourceModel from '@/database/models/server/resource';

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

    const context: ActionContext = {
        serverUrl,
        driveId,
        path,
        resources: selected,
        // The space the folder belongs to, so space actions (rename, image,
        // duplicate, ...) can gate on its permissions. Same drive the space
        // routes resolve from the alias.
        drive: driveModel ? spaceFromDriveModel(driveModel) : undefined,
        navigate: navigateToPath,
        prompt,
        confirm,
    };

    // Close first, then run: an action that prompts/confirms/navigates pushes
    // another route, and resolving back onto a dismissed sheet afterwards would
    // pop the wrong screen. `run` is wrapped here (ContextActions/ActionMenuItem
    // only close *after* `run()` resolves) to keep that ordering.
    const {action: fromPoint} = useExtensionPoint(GLOBAL_FILES_CONTEXT_ACTIONS);
    const actions = availableActions(context, [...fromPoint, ...openWithActions()]).map((action) => ({
        ...action,
        run: async (ctx: ActionContext) => {
            void navigateBack();
            await action.run(ctx);
        },
    }));

    return (
        <GtkBox className='flex-1'>
            <GtkLabel className='px-4 pb-1 pt-3'>
                {selected.length === 1 ? selected[0].name : `${selected.length} items`}
            </GtkLabel>
            <GtkScrolledWindow>
                {actions.length > 0 ? (
                    <ContextActions context={context} actions={actions} />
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
