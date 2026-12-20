import {Slot} from 'expo-router';
import HomeShell from '@/components/logged_in/shell/HomeShell';

/**
 * Home routes render inside the app shell. This is the group's equivalent of
 * mattermost's `(home)/_layout.tsx`: the group owns the durable chrome, the
 * authenticated layout above owns only the credential gate and providers.
 */
export default function HomeLayout() {
    return (
        <HomeShell>
            <Slot />
        </HomeShell>
    );
}
