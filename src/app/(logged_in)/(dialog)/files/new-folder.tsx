import {withDatabase, withObservables} from '@nozbe/watermelondb/react';
import CreateFolderModal from '@/screens/logged_in/files/modals/CreateFolderModal';
import {usePropsFromParams} from '@/hooks/props_from_params';
import {useSubmit} from '@/hooks/use_submit';
import {observeResourcesByParentPath} from '@/queries/servers/resource';
import {navigateBack} from '@/utils/navigation';
import {joinPath} from '@/utils/path';
import {resourceModelToResource} from '@/utils/resources';

import type {Database} from '@nozbe/watermelondb';
import type ResourceModel from '@/database/models/server/resource';

type Props = {driveId: string; path: string; resourceModels: ResourceModel[]};

function NewFolderInner({driveId, path, resourceModels}: Props) {
    const submit = useSubmit();
    const siblings = resourceModels.map(resourceModelToResource);
    const taken = new Set(siblings.map((resource) => resource.name));

    let suggestion = 'New folder';
    for (let n = 1; taken.has(suggestion); n++) suggestion = `New folder (${n})`;

    return (
        <CreateFolderModal
            resources={siblings}
            initialName={suggestion}
            onConfirm={async (name) => {
                await submit([['file.create-new-folder', [driveId, joinPath(path, name)]]], 'Failed to create folder');
            }}
            onCancel={() => void navigateBack()}
        />
    );
}

const enhance = withObservables(['driveId', 'path'], ({database, driveId, path}: {database: Database; driveId: string; path: string}) => ({
    resourceModels: observeResourcesByParentPath(database, driveId, path),
}));

const Enhanced = withDatabase(enhance(NewFolderInner));

export default function NewFolder() {
    const {driveId, path} = usePropsFromParams<{driveId: string; path: string}>();
    return <Enhanced driveId={driveId} path={path} />;
}
