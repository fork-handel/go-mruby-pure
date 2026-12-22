import AdwSpinner from '@plaatfm/ui/AdwSpinner';
import {BRAND_RUST} from '@plaatfm/core/constants';
import GtkBox from '@plaatfm/ui/GtkBox';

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
