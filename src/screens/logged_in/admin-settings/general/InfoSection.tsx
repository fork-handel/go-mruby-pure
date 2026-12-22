import AdwActionRow from '@plaatfm/ui/AdwActionRow';
import AdwPreferencesGroup from '@plaatfm/ui/AdwPreferencesGroup';
import VersionCheck from '@/components/VersionCheck';
import {canCheckForUpdates} from '@plaatfm/core/store/capabilities_store';
import GtkBox from '@plaatfm/ui/GtkBox';
import GtkLabel from '@plaatfm/ui/GtkLabel';
import {cn} from '@plaatfm/ui/cn';

/**
 * components/General/InfoSection.vue: what this server is. A logo beside a
 * two-item definition list is a web page's idea of it -- in Adwaita the
 * server's facts are rows of a group, like every other fact in the app.
 */
export default function InfoSection({
    edition,
    version,
    serverUrl,
}: {
    edition?: string;
    version: string;
    serverUrl: string;
}) {
    return (
        <AdwPreferencesGroup title='About this server'>
            {edition ? (
                <AdwActionRow title='Edition' suffix={<GtkLabel className={cn('')}>{edition}</GtkLabel>} />
            ) : null}

            <AdwActionRow
                title='Version'
                suffix={
                    <GtkBox className={cn('flex-row items-center gap-2')}>
                        <GtkLabel className={cn('')}>{version}</GtkLabel>
                        <VersionCheck enabled={canCheckForUpdates(serverUrl)} loading={false} updateAvailable={false} />
                    </GtkBox>
                }
            />
        </AdwPreferencesGroup>
    );
}
