import {Redirect, Stack, usePathname} from 'expo-router';
import {Platform} from 'react-native';

import {useHasCredentials} from '@/hooks/use_has_credentials';
import {withServerDatabase} from '@plaatfm/core/database/components';
import {logDebug} from '@plaatfm/core/utils/log';

export const unstable_settings = {anchor: '(home)'};

/**
 * The authenticated tree, in mattermost's shape
 * (`refs/mattermost-mobile/app/routes/(authenticated)/_layout.tsx`): a
 * credential gate, the provider composition (applied by `withServerDatabase`
 * below) and a Stack. It does not fetch, reset stores or subscribe -- the home
 * group owns the shell, entry actions own the data, `init/` owns the transport.
 */
function AuthenticatedStack() {
    return (
        <Stack screenOptions={{headerShown: false}}>
            <Stack.Screen name='(home)' />
            <Stack.Screen name='(dialog)' options={{presentation: 'transparentModal', animation: 'fade'}} />
            <Stack.Screen
                name='actions'
                options={{
                    presentation: Platform.select({
                        web: 'transparentModal',
                        default: 'formSheet',
                    }),
                    sheetAllowedDetents: 'fitToContents',
                    sheetGrabberVisible: true,
                    sheetCornerRadius: 16,
                }}
            />
        </Stack>
    );
}

const AuthenticatedStackWithDatabase = withServerDatabase(AuthenticatedStack);

/**
 * Credential gate, outside `withServerDatabase`: that HOC renders null until
 * a server row exists in the database, so a direct load of a protected URL
 * while signed out (no server rows) would blank forever and the redirect to
 * the sign-in screen would never run. The gate must be able to fire with no
 * database at all. With credentials, the HOC below supplies the providers
 * (DatabaseProvider + ServerProvider + ThemeProvider) and remounts the tree
 * when the server switches.
 */
export default function AuthenticatedLayout() {
    const hasCredentials = useHasCredentials();
    const pathname = usePathname();
    logDebug('AuthenticatedLayout: credential gate', hasCredentials, pathname);

    if (hasCredentials === null) {
        return null; // Loading
    }

    if (!hasCredentials) {
        const redirectUrl = pathname && pathname !== '/' ? pathname : undefined;
        return <Redirect href={redirectUrl ? {pathname: '/(logged_out)', params: {redirectUrl}} : '/(logged_out)'} />;
    }

    return <AuthenticatedStackWithDatabase />;
}
