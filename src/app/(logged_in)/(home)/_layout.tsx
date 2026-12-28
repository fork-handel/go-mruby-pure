import {Slot} from 'expo-router';
import {useWatchOpen} from '@/hooks/watch_open';
import HomeShell from '@/components/shell/HomeShell';

/**
 * Home routes render inside the app shell. This is the group's equivalent of
 * mattermost's `(home)/_layout.tsx`: the group owns the durable chrome, the
 * authenticated layout above owns only the credential gate and providers.
 */
export default function HomeLayout() {
    useWatchOpen();
    return (
        <HomeShell>
            <Slot />
        </HomeShell>
    );
}
