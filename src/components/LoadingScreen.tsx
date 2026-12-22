import AdwSpinner from '@plaatfm/ui/AdwSpinner';
import {BRAND_RUST} from '@plaatfm/core/constants';
import GtkBox from '@plaatfm/ui/GtkBox';
import GtkLabel from '@plaatfm/ui/GtkLabel';

/**
 * Port of web-pkg/src/components/AppTemplates/PartialViews/LoadingScreen.vue.
 */
export default function LoadingScreen() {
    return (
        <GtkBox className='h-full items-center justify-center'>
            <AdwSpinner size='large' color={BRAND_RUST} />
            <GtkLabel className='sr-only'>Loading app</GtkLabel>
        </GtkBox>
    );
}
