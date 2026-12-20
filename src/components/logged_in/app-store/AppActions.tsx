/**
 * Port of web-app-app-store/src/components/AppActions.vue.
 *
 * The web version resolves its actions (currently just "download") through
 * useAppActionsDownload() and web-pkg's generic action-menu machinery, none
 * of which is ported. Only the download action is exposed here, as a prop.
 */

import type {App, AppVersion} from '@/components/logged_in/app-store/types';
import GtkLabel from '@/components/adw/GtkLabel';
import GtkButton from '@/components/adw/GtkButton';

export default function AppActions({
    app,
    version,
    onDownload,
}: {
    app: App;
    version?: AppVersion;
    onDownload: (app: App, version?: AppVersion) => void;
}) {
    return (
        <GtkButton
            onPress={() => onDownload(app, version)}
            accessibilityRole='button'
            accessibilityLabel='Download'
            className='self-start px-2 py-1'
        >
            <GtkLabel className=''>Download</GtkLabel>
        </GtkButton>
    );
}
