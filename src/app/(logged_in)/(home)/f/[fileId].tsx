import {useEffect, useState} from 'react';

import {isPersonalDrive} from '@plaatfm/core/client/rest/drives';
import {useServerUrl} from '@plaatfm/core/context/server';
import {fetchPathForFileId} from '@plaatfm/core/commands/remote/file';
import {usePropsFromParams} from '@/hooks/props_from_params';
import {FileEditor} from '@/screens/logged_in/editor/FileEditor';
import {FileRoute} from '@/screens/logged_in/preview/FileRoute';

type Params = {
    fileId: string;
    /** Hints from in-app navigation (`navigateToEditor`); a pasted private link has only the id. */
    drive?: string;
    path?: string;
};

/**
 * The editor: `/f/<fileId>`. Whatever opens here is launched for editing -- an external app gets a
 * write token (a read token only where the file is not writable). Pictures, video and audio belong to
 * the read-only `/preview` screen and are handed over to it; a folder goes to its file list.
 *
 * In-app navigation brings the drive and the path along. A bare private link (only the id) is
 * resolved as web's resolvePrivateLink.vue does: `oc:meta-path-for-user` resolves relative to the
 * signed-in user, i.e. the personal drive -- a link into a project space or a share still needs the
 * space lookup web does through LibreGraph (TODO once that exists).
 */
export default function FileById() {
    const params = usePropsFromParams<Params>();
    const fileId = String(params.fileId ?? '');
    const hintedDrive = params.drive ? String(params.drive) : undefined;
    const hintedPath = params.path ? String(params.path) : undefined;
    const serverUrl = useServerUrl();
    const [path, setPath] = useState(hintedPath);
    const [error, setError] = useState<string>();

    useEffect(() => {
        if (path) return;
        if (!fileId) {
            setError('The link is missing required information.');
            return;
        }
        let cancelled = false;
        fetchPathForFileId(serverUrl, fileId).then((result) => {
            if (cancelled) return;
            if (result.error || !result.path) {
                setError(
                    result.error instanceof Error
                        ? result.error.message
                        : String(result.error ?? 'The file was not found.'),
                );
                return;
            }
            setPath(result.path);
        });
        return () => {
            cancelled = true;
        };
    }, [fileId, serverUrl, path]);

    return (
        <FileRoute
            error={error}
            target={(drives) => ({
                drive: hintedDrive
                    ? drives.find((candidate) => candidate.driveAlias === hintedDrive)
                    : drives.find(isPersonalDrive),
                path,
            })}
        >
            {(file) => <FileEditor {...file} />}
        </FileRoute>
    );
}
