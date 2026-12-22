import {logout} from '@plaatfm/core/commands/remote/session';
import {useServerUrl} from '@plaatfm/core/context/server';
import PlainCard from '@/components/PlainCard';
import GtkBox from '@plaatfm/ui/GtkBox';
import GtkLabel from '@plaatfm/ui/GtkLabel';
import GtkButton from '@plaatfm/ui/GtkButton';

/**
 * Port of pages/logout.vue. Vue's route is reachable signed out — it shows a
 * "Logged out" confirmation with a "Log in again" link, reached *after*
 * `authService` already cleared the session. This repo's `/logout` sits
 * inside `(logged_in)`, which only mounts while signed in (see `src/app/_layout.tsx`),
 * so here it's the trigger: pressing the button calls `signOut()`, and the
 * root layout's guard swaps to `(logged_out)` once the session clears.
 */
export default function Logout() {
    const serverUrl = useServerUrl();

    return (
        <GtkBox className='flex-1 items-center justify-center p-4'>
            <PlainCard title='Log out' description='You will be redirected to the sign-in screen.' icon='door-open'>
                <GtkButton
                    accessibilityRole='button'
                    onPress={() => void (serverUrl && logout(serverUrl, undefined))}
                    className='w-full items-center p-2'
                >
                    <GtkLabel className=''>Log out</GtkLabel>
                </GtkButton>
            </PlainCard>
        </GtkBox>
    );
}
