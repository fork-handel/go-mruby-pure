import type {Resource} from '@plaatfm/core/client/rest/webdav';
import type {MenuSelection} from '@plaatfm/extension-system/menuItem';
import SideBar from '@/components/shell/SideBar';
import {useSideBarPanels} from '@/screens/logged_in/files/sidebar/panels';
import {confirm, prompt} from '@plaatfm/core/utils/dialogs_store';
import {closeSideBar, openSideBarPanel} from '@plaatfm/core/store/side_bar_store';
import {useSideBar} from '@/hooks/side_bar';
import {useServerUrl} from '@plaatfm/core/context/server';
import {navigateToPath} from '@plaatfm/core/utils/navigation';

/**
 * Every viewer's details pane.
 *
 * AppWrapper.vue selects the open file and hands FileSideBar the space, so a
 * viewer's pane is the files app's own -- the whole `global.files.sidebar`
 * set, not a cut-down one. Details, actions, shares, versions and activities
 * are properties of a *cloud* file rather than of its bytes, so they do not
 * depend on what is drawing the file.
 *
 * The context is built here rather than asked of each screen: all of it is
 * the open file and its drive, which is the same in every viewer.
 */
export default function ViewerDetails({resource, driveId}: {resource: Resource; driveId: string}) {
    const {activePanel} = useSideBar();

    const ctx: MenuSelection = {
        serverUrl: useServerUrl(),
        driveId,
        path: resource.path,
        resources: [resource],
    };

    const panels = useSideBarPanels({resources: [resource], ctx});

    return (
        <SideBar resources={[resource]} panels={panels} activePanelId={activePanel} onSelectPanel={openSideBarPanel} />
    );
}
