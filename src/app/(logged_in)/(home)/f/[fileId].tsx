import {withDatabase, withObservables} from '@nozbe/watermelondb/react';
import {useEffect, useState} from 'react';
import {useLocalSearchParams} from 'expo-router';

import {fetchDrives} from '@/actions/remote/drive';
import type {Space} from '@/api/domain';
import {isPersonalDrive} from '@/api/rest/drives';
import AdwSpinner from '@/components/adw/AdwSpinner';
import GtkBox from '@/components/adw/GtkBox';
import GtkLabel from '@/components/adw/GtkLabel';
import {useServerUrl} from '@/context/server';
import {fetchPathForFileId} from '@/actions/remote/file';
import {observeSpaces} from '@/queries/servers/drive';
import useDidMount from '@/hooks/useDidMount';
import {navigateToSpace} from '@/utils/navigation';

import type {Database} from '@nozbe/watermelondb';

type Props = {
    drives: Space[];
};

/**
 * Ported from web-runtime/src/pages/resolvePrivateLink.vue, reduced to its
 * core: resolve the file id to a path, then redirect there. Web's version
 * additionally resolves the owning *space* via `getResourceContext` (a
 * LibreGraph lookup this port doesn't have) and branches to the shares list
 * for share-jail ids, opens the resource's default app, and preserves
 * hidden-share filter query params — none of that is ported.
 *
 * `oc:meta-path-for-user` (api/pathForFileId.ts) resolves relative to the
 * signed-in user, i.e. the personal drive, so this always redirects into the
 * personal space's file list. A private link into a project space or a share
 * needs the space lookup above to route correctly — TODO once that exists.
 */
function FileById({drives}: Props) {
    const {fileId} = useLocalSearchParams<{fileId: string}>();
    const serverUrl = useServerUrl();
    const [loading, setLoading] = useState(!drives.length);
    const [error, setError] = useState<string | null>(null);

    const personal = drives.find(isPersonalDrive);

    useDidMount(() => {
        if (!serverUrl) {
            setError('No active server.');
            setLoading(false);
            return;
        }
        fetchDrives(serverUrl).finally(() => setLoading(false));
    });

    useEffect(() => {
        if (loading) {
            return;
        }
        if (!serverUrl || !fileId) {
            setError('The link is missing required information.');
            return;
        }
        if (!personal) {
            setError('No personal space was found for this account.');
            return;
        }
        let cancelled = false;
        fetchPathForFileId(serverUrl, fileId).then(({path, error}) => {
            if (cancelled) {
                return;
            }
            if (error || !path) {
                setError(error instanceof Error ? error.message : String(error ?? 'The file was not found.'));
                return;
            }
            navigateToSpace(personal.driveAlias, path, true);
        });
        return () => {
            cancelled = true;
        };
    }, [loading, personal?.id, fileId, serverUrl]);

    return (
        <GtkBox className='flex-1 items-center justify-center p-8'>
            {error ? (
                <GtkBox className='w-full max-w-sm items-center gap-2 p-6'>
                    <GtkLabel className=''>{'An error occurred while resolving the link'}</GtkLabel>
                    <GtkLabel className='text-center'>
                        {
                            'The link you are trying to access is invalid or you do not have permission to view the content.'
                        }
                    </GtkLabel>
                </GtkBox>
            ) : (
                <AdwSpinner />
            )}
        </GtkBox>
    );
}

const enhanced = withObservables([], ({database}: {database: Database}) => ({
    drives: observeSpaces(database),
}));

export default withDatabase(enhanced(FileById));
