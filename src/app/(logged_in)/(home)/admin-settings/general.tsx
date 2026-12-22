import GtkBox from '@plaatfm/ui/GtkBox';
import GtkScrolledWindow from '@plaatfm/ui/GtkScrolledWindow';
import AppTemplate from '@/screens/logged_in/admin-settings/AppTemplate';
import RequireAbility from '@/screens/logged_in/admin-settings/RequireAbility';
import InfoSection from '@/screens/logged_in/admin-settings/general/InfoSection';
import {serverEdition, serverVersion} from '@plaatfm/core/store/capabilities_store';
import {useServerUrl} from '@plaatfm/core/context/server';
import {cn} from '@plaatfm/ui/cn';

/**
 * General.vue: what this server is -- one AdwPreferencesPage of groups rather
 * than a logo beside a table followed by loose labels over bare inputs.
 */
function AdminGeneral() {
    const serverUrl = useServerUrl();
    return (
        <AppTemplate>
            <GtkScrolledWindow contentContainerClassName={cn('items-center p-4')}>
                <GtkBox className={cn('w-full max-w-[640px] gap-5')}>
                    <InfoSection
                        edition={serverEdition(serverUrl)}
                        version={serverVersion(serverUrl)}
                        serverUrl={serverUrl}
                    />
                </GtkBox>
            </GtkScrolledWindow>
        </AppTemplate>
    );
}

export default function Guarded() {
    return (
        <RequireAbility action='read-all' subject='Setting'>
            <AdminGeneral />
        </RequireAbility>
    );
}
