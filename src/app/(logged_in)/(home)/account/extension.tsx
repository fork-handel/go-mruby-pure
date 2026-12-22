import {APP_RUNTIME_PREFERENCES_PANELS} from '@plaatfm/extension-system/extension-points';
import {useExtensionPoint} from '@/extensions/points';
import {useLocalSearchParams} from 'expo-router';
import GtkBox from '@plaatfm/ui/GtkBox';
import GtkLabel from '@plaatfm/ui/GtkLabel';

/**
 * Port of pages/account/accountExtensionLayout.vue: renders whichever
 * `accountExtension` is registered on `APP_RUNTIME_PREFERENCES_PANELS`,
 * selected by `?extension-id=` exactly as Vue's route does. The panels
 * themselves are contributed, not listed here — account/_layout.tsx registers
 * the one web-runtime ships (App Tokens) and derives its nav entry from the
 * same registration.
 */
export default function AccountExtension() {
    const {'extension-id': extensionId} = useLocalSearchParams<{'extension-id'?: string}>();
    const {accountExtension: extensions} = useExtensionPoint(APP_RUNTIME_PREFERENCES_PANELS);
    const extension = extensionId ? extensions.find((e) => e.id === extensionId) : extensions[0];

    if (!extension) {
        return (
            <GtkBox className='p-4'>
                <GtkLabel className=''>This settings page is not available.</GtkLabel>
            </GtkBox>
        );
    }

    const Panel = extension.component;
    return <Panel />;
}
