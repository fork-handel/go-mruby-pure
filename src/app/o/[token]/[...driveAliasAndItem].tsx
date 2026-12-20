import GtkBox from '@/components/adw/GtkBox';
import GtkLabel from '@/components/adw/GtkLabel';

/**
 * `/o/:token` is the OCM link resolver. opencloud-web refuses it outright
 * (`resolvePublicLink.vue`: "Opening files from remote is disabled"), because
 * a link to a file on another server must not be opened from the anonymous
 * resolver. This app used to browse it like a public link; this matches the
 * reference instead.
 */
export default function OcmLink() {
    return (
        <GtkBox className='flex-1 items-center justify-center p-8'>
            <GtkBox className='w-full max-w-sm items-center gap-2 p-6'>
                <GtkLabel className=''>Opening files from remote is disabled</GtkLabel>
                <GtkLabel className='text-center'>Open this share from the OpenCloud account that owns it.</GtkLabel>
            </GtkBox>
        </GtkBox>
    );
}
