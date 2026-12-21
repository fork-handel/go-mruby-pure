import {useEffect} from 'react';
import {Slot} from 'expo-router';
import GtkBox from '@plaatfm/ui/GtkBox';
import {clearAppChrome, setAppChrome} from '@plaatfm/extension-system/external-apps/chrome';

/** accountLayout.vue's shell. Each page owns its own width now, the
 *  settings page being an AdwPreferencesPage rather than a table. */
export default function AccountLayout() {
    useEffect(() => {
        setAppChrome('account', {showContentHeader: false});
        return () => clearAppChrome('account');
    }, []);

    return (
        <GtkBox className='flex-1'>
            <Slot />
        </GtkBox>
    );
}
