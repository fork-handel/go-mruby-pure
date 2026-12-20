import AdwToolbarView from '@/components/adw/AdwToolbarView';
import SidebarHeaderBar from '@/components/logged_in/shell/topbar/SidebarHeaderBar';
import SidebarNav from '@/components/logged_in/shell/sidebar/SidebarNav';
import {useNavigation} from '@/hooks/navigation';

/**
 * The window's navigation pane: its own header bar above the app's places,
 * as Adwaita gives each pane of a split view its own bar.
 *
 * Rendered through `app.runtime.sidebar`, so it takes no props -- the app it
 * belongs to is whichever one is on screen.
 */
export default function PlacesSidebar() {
    const {app} = useNavigation();

    return (
        <AdwToolbarView topBar={<SidebarHeaderBar appId={app} />}>
            <SidebarNav appId={app} />
        </AdwToolbarView>
    );
}
