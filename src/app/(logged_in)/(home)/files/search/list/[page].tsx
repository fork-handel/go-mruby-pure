import {useEffect} from 'react';
import {usePropsFromParams} from '@/hooks/props_from_params';
import type {ActionContext} from '@/actions';
import AdwSpinner from '@plaatfm/ui/AdwSpinner';
import GtkBox from '@plaatfm/ui/GtkBox';
import ErrorScreen from '@/components/ErrorScreen';
import DetailsPane from '@/components/logged_in/shell/DetailsPane';
import SideBar from '@/components/logged_in/shell/SideBar';
import {APP_FILES_FOLDER_VIEWS_SEARCH} from '@plaatfm/extension-system/extension-points';
import AppBar from '@/components/logged_in/files/AppBar';
import {useSideBarPanels} from '@/components/logged_in/files/sidebar/panels';
import SearchList from '@/components/logged_in/search/SearchList';
import {splitDriveId} from '@/components/logged_in/search/ResourcePreview';
import {useSearch} from '@/queries/useSearch';
import {PAGE_SIZE} from '@/app/(logged_in)/(home)/files/search/list/index';
import {confirm, prompt} from '@/store/dialogs_store';
import {replaceSelection} from '@/store/selection_store';
import {useSelection} from '@/hooks/selection';
import {openSideBarPanel} from '@/store/side_bar_store';
import {useSideBar} from '@/hooks/side_bar';
import {useServerUrl} from '@/context/server';
import {navigateToPath} from '@/utils/navigation';

export default function FilesSearchListPage() {
    const {term = '', page} = usePropsFromParams<{term?: string; page?: string}>();
    const pageNum = Math.max(1, Number(page) || 1);
    const serverUrl = useServerUrl();
    const {data, isLoading, error, search} = useSearch();
    const {activePanel} = useSideBar();
    const {resources: selectionResources} = useSelection('search');

    useEffect(() => {
        const controller = new AbortController();
        void search(term, pageNum * PAGE_SIZE, controller.signal);
        return () => controller.abort();
    }, [term, pageNum, search]);

    const all = data?.resources ?? [];
    const resources = all.slice((pageNum - 1) * PAGE_SIZE, pageNum * PAGE_SIZE);

    const selected = selectionResources[0];
    const ctx: ActionContext | undefined = selected
        ? {
              ...splitDriveId(selected),
              serverUrl,
              resources: [...selectionResources],
              navigate: navigateToPath,
              prompt,
              confirm,
          }
        : undefined;
    const panels = useSideBarPanels({resources: selectionResources, ctx});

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
                <AppBar
                    root={`Search results for "${term}" (page ${pageNum})`}
                    path='/'
                    onNavigate={() => {}}
                    viewPoint={APP_FILES_FOLDER_VIEWS_SEARCH}
                />
                {isLoading ? (
                    <GtkBox className='flex-1 items-center justify-center'>
                        <AdwSpinner />
                    </GtkBox>
                ) : (
                    <SearchList
                        resources={resources}
                        loading={false}
                        refreshing={isLoading}
                        onRefresh={() => {
                            void search(term, pageNum * PAGE_SIZE);
                        }}
                        onOpen={(resource) => replaceSelection('search', [resource])}
                        onAct={(resources) => replaceSelection('search', resources)}
                    />
                )}
            </GtkBox>
        </DetailsPane>
    );
}
