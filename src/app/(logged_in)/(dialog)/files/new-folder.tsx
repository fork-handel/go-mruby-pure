import {withDatabase, withObservables} from '@nozbe/watermelondb/react';
import FileNameModal from '@/screens/logged_in/modals/FileNameModal';
import {validateResourceName} from '@/utils/validation/resource';
import {usePropsFromParams} from '@/hooks/props_from_params';
import {useNameForm} from '@/hooks/name_form';
import {observeResourcesByParentPath} from '@plaatfm/core/queries/servers/resource';
import {navigateBack} from '@plaatfm/core/utils/navigation';
import {joinPath} from '@plaatfm/core/utils/path';
import {resourceModelToResource} from '@plaatfm/core/utils/resources';

import type {Database} from '@nozbe/watermelondb';
import type ResourceModel from '@plaatfm/core/database/models/server/resource';

type Props = {driveId: string; path: string; resourceModels: ResourceModel[]};

function NewFolderInner({driveId, path, resourceModels}: Props) {
    const siblings = resourceModels.map(resourceModelToResource);
    const taken = new Set(siblings.map((resource) => resource.name));

    let suggestion = 'New folder';
    for (let n = 1; taken.has(suggestion); n++) suggestion = `New folder (${n})`;

    const form = useNameForm(suggestion, (name) => validateResourceName(name, siblings));

    function submit() {
        if (!form.check()) return;
        void form.request.send([['file.create-new-folder', [driveId, joinPath(path, form.name)]]]);
    }

    return (
        <FileNameModal
            heading='New folder'
            label='Folder name'
            confirmLabel='Create'
            name={form.name}
            fieldError={form.fieldError}
            canSave={form.canSave}
            saving={form.request.saving}
            error={form.request.error}
            onChange={form.setName}
            onSubmit={submit}
            onCancel={() => void navigateBack()}
        />
    );
}

const enhance = withObservables(
    ['driveId', 'path'],
    ({database, driveId, path}: {database: Database; driveId: string; path: string}) => ({
        resourceModels: observeResourcesByParentPath(database, driveId, path),
    }),
);

const Enhanced = withDatabase(enhance(NewFolderInner));

export default function NewFolder() {
    const {driveId, path} = usePropsFromParams<{driveId: string; path: string}>();
    return <Enhanced driveId={driveId} path={path} />;
}
