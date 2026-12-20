import {useCallback, useState} from 'react';

import {fetchDrives} from '@/actions/remote/drive';
import type {Space} from '@/api/domain';
import ErrorScreen from '@/components/ErrorScreen';
import AdwSpinner from '@/components/adw/AdwSpinner';
import GtkBox from '@/components/adw/GtkBox';
import DetailsPane from '@/components/logged_in/shell/DetailsPane';
import SideBar, {type SideBarPanel} from '@/components/logged_in/shell/SideBar';
import ProjectsList from '@/components/logged_in/spaces/ProjectsList';
import SpaceNoSelection from '@/components/logged_in/spaces/sidebar/SpaceNoSelection';
import {useServerUrl} from '@/context/server';
import {APP_FILES_FOLDER_VIEWS_TRASH_OVERVIEW} from '@/extension-system/extension-points';
import AppBar from '@/extensions/files/components/AppBar';
import useDidMount from '@/hooks/useDidMount';
import {navigateToTrash} from '@/utils/navigation';

type Props = {

    /** From the connector (index.ts): the drives in the server database. */
    drives: Space[];
};

const NO_SELECTION_PANELS: SideBarPanel[] = [
    {id: 'details', label: 'Details', isRoot: true, render: () => <SpaceNoSelection/>},
];


/**
 * refs/mattermost-mobile/app/screens/pinned_messages/pinned_messages.tsx:
 * data arrives as props from the database; the screen asks the server for
 * fresh data on mount and on pull-to-refresh, through the remote action,
 * which writes to the database -- and the connector re-renders this with it.
 */
export default function TrashOverview({drives}: Props) {
    const serverUrl = useServerUrl();
    const [loading, setLoading] = useState(!drives.length);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState<unknown>();

    useDidMount(() => {
        fetchDrives(serverUrl).then((result) => {
            if ('error' in result) {
                setError(result.error);
            }
        }).finally(() => setLoading(false));
    });

    const onRefresh = useCallback(async () => {
        setRefreshing(true);
        const result = await fetchDrives(serverUrl);
        setError('error' in result ? result.error : undefined);
        setRefreshing(false);
    }, [serverUrl]);

    const open = (driveAlias: string) => {
        navigateToTrash(driveAlias);
    };

    // Stale data beats an error page: only fail when there is nothing to show.
    if (error && !drives.length) {
        return <ErrorScreen error={error}/>;
    }

    return (
        <DetailsPane
            sidebar={
                <SideBar
                    resources={[]}
                    panels={NO_SELECTION_PANELS}
                />
            }
        >
            <GtkBox className='min-w-0 flex-1'>
                <AppBar
                    root='Deleted files'
                    path='/'
                    onNavigate={() => {}}
                    viewPoint={APP_FILES_FOLDER_VIEWS_TRASH_OVERVIEW}
                />
                {loading ? (
                    <GtkBox className='flex-1 items-center justify-center'>
                        <AdwSpinner/>
                    </GtkBox>
                ) : (
                    <ProjectsList
                        spaces={drives.filter((d) => !!d.driveAlias)}
                        selectedIds={[]}
                        refreshing={refreshing}
                        onRefresh={onRefresh}
                        onOpen={(space) => open(space.driveAlias!)}
                        onToggleSelect={(space) => open(space.driveAlias!)}
                    />
                )}
            </GtkBox>
        </DetailsPane>
    );
}
