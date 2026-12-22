import {withDatabase, withObservables} from '@nozbe/watermelondb/react';
import {useState, type ReactElement} from 'react';
import AppWrapper from '@/components/shell/AppWrapper';
import {fetchDrives} from '@plaatfm/core/commands/remote/drive';
import {useServerUrl} from '@plaatfm/core/context/server';
import useDidMount from '@plaatfm/ui/useDidMount';
import {observeSpaces} from '@plaatfm/core/queries/servers/drive';
import {parentPath} from '@plaatfm/core/utils/path';

import type {Database} from '@nozbe/watermelondb';
import type {Space} from '@plaatfm/core/client/domain';
import type {FileScreenProps} from '@/hooks/open_file';

/** Where a route says the file is. `path` may still be undefined while it is being worked out. */
export type FileTarget = {drive?: Space; path?: string};

type Props = {
    /** The screen to show once a drive and path are known -- the route decides which one. */
    children: (file: FileScreenProps) => ReactElement;
    /** Picks the drive and path out of the loaded drives: from the URL's segments, or from a file id. */
    target: (drives: Space[]) => FileTarget;
    /** The route's own failure, e.g. an id that did not resolve. */
    error?: string;
};

const enhance = withObservables([], ({database}: {database: Database}) => ({
    drives: observeSpaces(database),
}));

/**
 * The part `/preview/<drive>/<path>` and `/f/<fileId>` have in common: getting from the route to a drive
 * and a path. Loads the drives, waits for the route to name a drive and a path, and renders the route's own
 * screen with them; until then, and on failure, it shows the loading and error page. It says nothing about
 * what the screen is -- that is the route's.
 */
function FileRouteInner({drives, children, target, error}: Props & {drives: Space[]}) {
    const serverUrl = useServerUrl();
    const [loading, setLoading] = useState(!drives.length);
    const [drivesError, setDrivesError] = useState<unknown>();

    useDidMount(() => {
        fetchDrives(serverUrl)
            .then((result) => {
                if ('error' in result) setDrivesError(result.error);
            })
            .finally(() => setLoading(false));
    });

    const {drive, path} = target(drives);

    if (drive && path !== undefined && !error) {
        const resolved = drive as FileScreenProps['drive'];
        return children({
            drive: resolved,
            driveId: resolved.id,
            path,
            folder: parentPath(path),
        });
    }

    const message =
        error ??
        (drivesError && !drive
            ? ((drivesError as Error).message ?? String(drivesError))
            : !loading && !drive
              ? 'File not found'
              : undefined);

    return (
        <AppWrapper isLoading={!message} loadingError={message ? {message} : null}>
            {null}
        </AppWrapper>
    );
}

export const FileRoute = withDatabase(enhance(FileRouteInner)) as unknown as (props: Props) => ReactElement;
