import ErrorScreen from '@/components/ErrorScreen';
import {useLocalSearchParams} from 'expo-router';
import {Linking} from 'react-native';
import {useCallback, useEffect, useRef, useState} from 'react';
import AdwSpinner from '@plaatfm/ui/AdwSpinner';
import GtkLabel from '@plaatfm/ui/GtkLabel';
import AppBar from '@/screens/logged_in/files/AppBar';
import ResourceList from '@/screens/logged_in/files/ResourceList';
import SideBar from '@/components/shell/SideBar';
import DetailsPane from '@/components/shell/DetailsPane';
import {useSideBarPanels} from '@/screens/logged_in/files/sidebar/panels';
import {replaceSelection} from '@plaatfm/core/store/selection_store';
import {useSelection} from '@/hooks/selection';
import {closeSideBar, openSideBarPanel} from '@plaatfm/core/store/side_bar_store';
import {useSideBar} from '@/hooks/side_bar';
import {linkAuthHeaders, listLink, linkSource} from '@plaatfm/core/client/rest/public_link';
import {useServerUrl} from '@plaatfm/core/context/server';
import {usePropsFromParams} from '@/hooks/props_from_params';
import GtkBox from '@plaatfm/ui/GtkBox';
import {navigateToFileLink} from '@plaatfm/core/utils/navigation';

export default function FilesLinkItem() {
    const params = useLocalSearchParams<{driveAliasAndItem?: string | string[]}>();
    const segments = ([] as string[]).concat(params.driveAliasAndItem ?? []);
    const [token, ...rest] = segments;
    const path = `/${rest.join('/')}`;
    const serverUrl = useServerUrl();
    const {password} = usePropsFromParams<{password?: string}>();
    const {activePanel} = useSideBar();
    const owner = `link:${token ?? ''}:${path}`;
    const {resources: selectionResources} = useSelection(owner);

    const [data, setData] = useState<Awaited<ReturnType<typeof listLink>> | undefined>(undefined);
    const [isLoading, setIsLoading] = useState(false);
    const [isFetching, setIsFetching] = useState(false);
    const [error, setError] = useState<unknown>(undefined);
    const [refreshKey, setRefreshKey] = useState(0);

    const hasDataRef = useRef(false);
    hasDataRef.current = data !== undefined;
    useEffect(() => {
        if (!token || !serverUrl) {
            setData(undefined);
            setError(undefined);
            setIsLoading(false);
            setIsFetching(false);
            return;
        }
        let cancelled = false;
        setIsLoading(!hasDataRef.current);
        setIsFetching(true);
        setError(undefined);
        listLink(serverUrl, 'public-link', token, path, {password: password || undefined})
            .then((result) => {
                if (!cancelled) setData(result);
            })
            .catch((e: unknown) => {
                if (!cancelled) setError(e);
            })
            .finally(() => {
                if (!cancelled) {
                    setIsLoading(false);
                    setIsFetching(false);
                }
            });
        return () => {
            cancelled = true;
        };
    }, [token, path, serverUrl, refreshKey, password]);

    const refetch = useCallback(() => {
        setRefreshKey((k) => k + 1);
    }, []);

    const navigate = (target: string) => navigateToFileLink(token, target);

    const panels = useSideBarPanels({resources: selectionResources});

    if (error) {
        return <ErrorScreen error={error} />;
    }

    return (
        <DetailsPane
            sidebar={
                <SideBar
                    resources={selectionResources}
                    panels={panels}
                    activePanelId={activePanel}
                    onSelectPanel={openSideBarPanel}
                />
            }
        >
            <GtkBox className='min-w-0 flex-1'>
                <AppBar root={data?.self?.name ?? 'Shared'} path='/' onNavigate={() => {}} />
                {isLoading ? (
                    <GtkBox className='flex-1 items-center justify-center'>
                        <AdwSpinner />
                    </GtkBox>
                ) : (
                    <ResourceList
                        owner={owner}
                        resources={data?.children ?? []}
                        loading={false}
                        refreshing={isFetching}
                        onRefresh={refetch}
                        onOpen={(resource) => {
                            if (resource.type === 'folder') return navigate(resource.path);
                            void Linking.openURL(
                                linkSource(serverUrl, 'public-link', token, resource.path, linkAuthHeaders(password))
                                    .uri,
                            );
                        }}
                        onAct={(resources) => replaceSelection(owner, resources)}
                    />
                )}
            </GtkBox>
        </DetailsPane>
    );
}
