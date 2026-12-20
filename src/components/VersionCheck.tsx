import {Linking} from 'react-native';
import AdwSpinner from '@/components/adw/AdwSpinner';
import GtkBox from '@/components/adw/GtkBox';
import GtkImage from '@/components/adw/GtkImage';
import GtkLabel from '@/components/adw/GtkLabel';
import GtkButton from '@/components/adw/GtkButton';

/**
 * Port of web-pkg/src/components/VersionCheck.vue: shows "Checking for
 * updates"/"Up to date"/"Version X available" for the server's
 * `check-for-updates` capability.
 *
 * Web reads this from `useCapabilityStore` + `useUpdatesStore` (a Pinia store
 * that polls an update-channel endpoint) and `useAbility` for the "Critical"
 * tag's visibility. None of that exists on native yet, so this is a UI shell:
 * the caller resolves the capability check and the update-channel fetch and
 * passes the result down. Wire it up once those stores/composables are
 * ported.
 */
export default function VersionCheck({
    enabled,
    loading,
    updateAvailable,
    version,
    url,
    critical = false,
}: {
    /** capabilities.core['check-for-updates'] && no store error. */
    enabled: boolean;
    loading: boolean;
    updateAvailable: boolean;
    version?: string;
    url?: string;
    /** Only shown when the viewer can also manage settings (ability.can('read-all', 'Setting')). */
    critical?: boolean;
}) {
    if (!enabled) return null;

    if (loading) {
        return (
            <GtkBox className='flex-row items-center gap-1'>
                <GtkLabel className=''>Checking for updates</GtkLabel>
                <AdwSpinner size='small' />
            </GtkBox>
        );
    }

    if (!updateAvailable) {
        return (
            <GtkBox className='flex-row items-center gap-1'>
                <GtkLabel className=''>Up to date</GtkLabel>
                <GtkImage name='check' className='' />
            </GtkBox>
        );
    }

    return (
        <GtkBox className='flex-row items-center gap-1'>
            <GtkButton onPress={() => url && Linking.openURL(url)} className='flex-row items-center gap-1'>
                <GtkLabel className=''>Version {version} available</GtkLabel>
                <GtkImage name='refresh-cw' className='' />
            </GtkButton>
            {critical ? (
                <GtkBox className='ml-1 px-1.5 py-0.5'>
                    <GtkLabel className=''>Critical</GtkLabel>
                </GtkBox>
            ) : null}
        </GtkBox>
    );
}
