import AdwSpinner from '@/components/adw/AdwSpinner';
import {BRAND_RUST} from '@/constants';
import GtkBox from '@/components/adw/GtkBox';

/**
 * Port of web-pkg/src/components/AppLoadingSpinner.vue: a centered spinner
 * filling its container, used while an app iframe/screen loads.
 */
export default function AppLoadingSpinner() {
    return (
        <GtkBox className='size-full items-center justify-center'>
            <AdwSpinner size='large' color={BRAND_RUST} />
        </GtkBox>
    );
}
