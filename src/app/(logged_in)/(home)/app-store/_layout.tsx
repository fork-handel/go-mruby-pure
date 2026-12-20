import {Slot} from 'expo-router';
import GtkBox from '@/components/adw/GtkBox';

/**
 * Port of web-app-app-store's LayoutContainer: this app has no sidebar nav
 * (no `extensions.ts` navItems, unlike mail/contacts) — just a single scrollable
 * content column, matching AppList.vue / AppDetails.vue.
 */
export default function AppStoreLayout() {
    return (
        <GtkBox className='flex-1 p-4'>
            <Slot />
        </GtkBox>
    );
}
