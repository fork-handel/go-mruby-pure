import {Link} from 'expo-router';

import PlainCard from '@/components/PlainCard';
import PlainShell from '@/components/PlainShell';
import GtkLabel from '@/components/adw/GtkLabel';
import GtkButton from '@/components/adw/GtkButton';

/**
 * Port of web-runtime/src/pages/accessDenied.vue, reduced to the fields this
 * app can actually resolve: no theme store (accessDeniedHelpUrl,
 * configStore.options.loginUrl), so the only affordance is "log in again".
 */
export default function AccessDenied() {
    return (
        <PlainShell title='Not logged in' testID='access_denied.screen'>
            <PlainCard
                title='Not logged in'
                testID='access_denied'
                description='This could be because of a routine safety log out, or because your account is either inactive or not yet authorized for use. Please try logging in after a while or seek help from your Administrator.'
                icon='id-card'
            >
                <Link href='/login' asChild>
                    <GtkButton accessibilityRole='button' className='w-full items-center p-3' testID='Log in again'>
                        <GtkLabel className=''>Log in again</GtkLabel>
                    </GtkButton>
                </Link>
            </PlainCard>
        </PlainShell>
    );
}
