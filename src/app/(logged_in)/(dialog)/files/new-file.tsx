import {withDatabase, withObservables} from '@nozbe/watermelondb/react';
import {validateResourceName} from '@/utils/validation/resource';
import FileNameModal from '@/screens/logged_in/modals/FileNameModal';
import {usePropsFromParams} from '@/hooks/props_from_params';
import {useNameForm} from '@/hooks/name_form';
import {observeResourcesByParentPath} from '@plaatfm/core/queries/servers/resource';
import {navigateBack, navigateToFile} from '@plaatfm/core/utils/navigation';
import {statResource} from '@plaatfm/core/commands/remote/resource';
import {useServerUrl} from '@plaatfm/core/context/server';
import {observeFileClaims} from '@plaatfm/core/queries/servers/apps';
import {creatableClaims} from '@plaatfm/core/utils/file_claims';
import {dedupeName} from '@plaatfm/core/upload/resolveConflicts';
import {joinPath} from '@plaatfm/core/utils/path';
import {resourceModelToResource} from '@plaatfm/core/utils/resources';
import {request} from '@plaatfm/extension-system/bus';

import type {Database} from '@nozbe/watermelondb';
import type ResourceModel from '@plaatfm/core/database/models/server/resource';
import type {ApplicationFileExtension} from '@plaatfm/extension-system/types';

type Props = {
    driveId: string;
    path: string;
    extension: string;
    driveAlias?: string;
    resourceModels: ResourceModel[];
    claims: ApplicationFileExtension[];
};

function NewFileInner({driveId, path, extension, driveAlias, resourceModels, claims}: Props) {
    const serverUrl = useServerUrl();
    const claim = creatableClaims(claims).find((candidate) => candidate.extension === extension);
    const siblings = resourceModels.map(resourceModelToResource);
    const form = useNameForm(
        dedupeName(
            `${claim?.newFileMenu?.defaultName?.() ?? 'New file'}.${extension}`,
            new Set(siblings.map((r) => r.name)),
        ),
        (name) => validateResourceName(name, siblings),
    );

    if (!claim) return null;

    async function submit() {
        if (!form.check()) return;
        const fileName = form.name;
        const result = (await form.request.send(
            [['file.create-new-file', [driveId, path, fileName, extension]]],
            `»${fileName}« was created successfully`,
        )) as {path?: string; routeName?: string} | undefined;
        // A file you just made is for editing: the same rule as openDefaultApp, so the editor (or the
        // preview for media) -- not whatever the claim's route segment would happen to open read-only.
        if (result?.path && result.routeName && driveAlias) {
            const stat =
                result.routeName === 'preview' ? await statResource(serverUrl, driveId, result.path) : undefined;
            if (stat?.resource) navigateToFile(driveAlias, stat.resource);
            else await request('file.navigate', [joinPath(`/${result.routeName}/${driveAlias}`, result.path)]);
        }
    }

    return (
        <FileNameModal
            heading='New file'
            label='File name'
            confirmLabel='Create'
            name={form.name}
            fieldError={form.fieldError}
            canSave={form.canSave}
            saving={form.request.saving}
            error={form.request.error}
            onChange={form.setName}
            onSubmit={() => void submit()}
            onCancel={() => void navigateBack()}
        />
    );
}

const enhance = withObservables(
    ['driveId', 'path'],
    ({database, driveId, path}: {database: Database; driveId: string; path: string}) => ({
        resourceModels: observeResourcesByParentPath(database, driveId, path),
        claims: observeFileClaims(database),
    }),
);

const Enhanced = withDatabase(enhance(NewFileInner));

export default function NewFile() {
    const {driveId, path, extension, driveAlias} = usePropsFromParams<{
        driveId: string;
        path: string;
        extension: string;
        driveAlias?: string;
    }>();
    return <Enhanced driveId={driveId} path={path} extension={extension} driveAlias={driveAlias} />;
}
