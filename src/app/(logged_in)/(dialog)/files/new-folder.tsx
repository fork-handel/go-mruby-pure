import {useEffect, useState} from 'react';
import CreateFolderModal from '@/components/logged_in/files/modals/CreateFolderModal';
import {fetchSiblingNames} from '@/actions/newFile';
import {usePropsFromParams} from '@/hooks/props_from_params';
import {useSubmit} from '@/hooks/use_submit';
import {navigateBack} from '@/utils/navigation';
import {joinPath} from '@/utils/path';

import type {Resource} from '@/api/rest/webdav';

export default function NewFolder() {
    const {driveId, path} = usePropsFromParams<{driveId: string; path: string}>();
    const [siblings, setSiblings] = useState<string[]>([]);
    const submit = useSubmit();

    useEffect(() => {
        let cancelled = false;
        void fetchSiblingNames(driveId, path).then((names) => {
            if (!cancelled) setSiblings(names);
        });
        return () => {
            cancelled = true;
        };
    }, [driveId, path]);

    let suggestion = 'New folder';
    for (let n = 1; siblings.includes(suggestion); n++) suggestion = `New folder (${n})`;

    return (
        <CreateFolderModal
            resources={siblings.map((name) => ({name}) as Resource)}
            initialName={suggestion}
            onConfirm={async (name) => {
                await submit([['file.create-new-folder', [driveId, joinPath(path, name)]]], 'Failed to create folder');
            }}
            onCancel={() => void navigateBack()}
        />
    );
}
