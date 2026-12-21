import {useEffect, useState} from 'react';
import {validateResourceName} from '@/components/logged_in/files/modals/CreateFolderModal';
import FileNameModal from '@/components/logged_in/modals/FileNameModal';
import {creatableClaims, defaultNewFileName, fetchSiblingNames} from '@/actions/newFile';
import {useExtensionBus} from '@plaatfm/extension-system/bus';
import {usePropsFromParams} from '@/hooks/props_from_params';
import {useSubmit} from '@/hooks/use_submit';
import {navigateBack} from '@/utils/navigation';
import {joinPath} from '@/utils/path';

import type {Resource} from '@/api/rest/webdav';

export default function NewFile() {
    const {driveId, path, extension, driveAlias} = usePropsFromParams<{
        driveId: string;
        path: string;
        extension: string;
        driveAlias?: string;
    }>();
    const [siblings, setSiblings] = useState<string[]>([]);
    const submit = useSubmit();
    const {request} = useExtensionBus();
    const claim = creatableClaims().find((candidate) => candidate.extension === extension);

    useEffect(() => {
        let cancelled = false;
        void fetchSiblingNames(driveId, path).then((names) => {
            if (!cancelled) setSiblings(names);
        });
        return () => {
            cancelled = true;
        };
    }, [driveId, path]);

    if (!claim) return null;
    const siblingResources = siblings.map((name) => ({name}) as Resource);

    return (
        <FileNameModal
            initialName={defaultNewFileName(claim, siblingResources)}
            label='File name'
            confirmLabel='Create'
            validate={(name) => validateResourceName(name, siblingResources)}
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
