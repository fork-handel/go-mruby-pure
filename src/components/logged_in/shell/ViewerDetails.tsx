import type {Resource} from '@/api/rest/webdav';
import type {ActionContext} from '@/actions';
import SideBar from '@/components/logged_in/shell/SideBar';
import {useSideBarPanels} from '@/extensions/files/components/sidebar/panels';
import {confirm, prompt} from '@/store/dialogs_store';
import {closeSideBar, openSideBarPanel} from '@/store/side_bar_store';
import {useSideBar} from '@/hooks/side_bar';
import {useServerUrl} from '@/context/server';
import {navigateToPath} from '@/utils/navigation';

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

    const ctx: ActionContext = {
        serverUrl: useServerUrl(),
        driveId,
        path: resource.path,
        resources: [resource],
        navigate: navigateToPath,
        prompt,
        confirm,
    };

    const panels = useSideBarPanels({resources: [resource], ctx});

    return (
        <SideBar resources={[resource]} panels={panels} activePanelId={activePanel} onSelectPanel={openSideBarPanel} />
    );
}
