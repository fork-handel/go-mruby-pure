import {withDatabase, withObservables} from '@nozbe/watermelondb/react';
import {validateResourceName} from '@/screens/logged_in/files/modals/CreateFolderModal';
import FileNameModal from '@/screens/logged_in/modals/FileNameModal';
import {usePropsFromParams} from '@/hooks/props_from_params';
import {useSubmit} from '@/hooks/use_submit';
import {observeResourcesByParentPath} from '@/queries/servers/resource';
import {navigateBack} from '@/utils/navigation';
import {observeFileClaims} from '@/queries/servers/apps';
import {creatableClaims} from '@/utils/file_claims';
import {dedupeName} from '@/upload/resolveConflicts';
import {joinPath} from '@/utils/path';
import {resourceModelToResource} from '@/utils/resources';
import {request} from '@plaatfm/extension-system/bus';

import type {Database} from '@nozbe/watermelondb';
import type ResourceModel from '@/database/models/server/resource';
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
    const submit = useSubmit();
    const claim = creatableClaims(claims).find((candidate) => candidate.extension === extension);
    const siblings = resourceModels.map(resourceModelToResource);

    if (!claim) return null;

    return (
        <FileNameModal
            initialName={dedupeName(`${claim.newFileMenu?.defaultName?.() ?? 'New file'}.${extension}`, new Set(siblings.map((r) => r.name)))}
            label='File name'
            confirmLabel='Create'
            validate={(name) => validateResourceName(name, siblings)}
            onConfirm={async (fileName) => {
                const result = (await submit(
                    [['file.create-new-file', [driveId, path, fileName, extension]]],
                    'Failed to create file',
                    `»${fileName}« was created successfully`,
                )) as {path?: string; routeName?: string} | undefined;
                // Same route shape as openDefaultApp: the app's route segment, the drive alias, the file's path.
                if (result?.path && result.routeName && driveAlias) {
                    await request('file.navigate', [joinPath(`/${result.routeName}/${driveAlias}`, result.path)]);
                }
            }}
            onCancel={() => void navigateBack()}
        />
    );
}

const enhance = withObservables(['driveId', 'path'], ({database, driveId, path}: {database: Database; driveId: string; path: string}) => ({
    resourceModels: observeResourcesByParentPath(database, driveId, path),
    claims: observeFileClaims(database),
}));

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
