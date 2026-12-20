import AdwSpinner from '@/components/adw/AdwSpinner';
import {BRAND_RUST} from '@/constants';
import GtkBox from '@/components/adw/GtkBox';
import GtkLabel from '@/components/adw/GtkLabel';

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
