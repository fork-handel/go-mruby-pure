import {Redirect, Stack, usePathname} from 'expo-router';
import {Platform} from 'react-native';

import {useHasCredentials} from '@/hooks/use_has_credentials';
import OcmLink from '@/app/o/[token]/[...driveAliasAndItem]';
import PublicLink from '@/app/s/[token]/[...driveAliasAndItem]';
import {withServerDatabase} from '@/database/components';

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

    if (hasCredentials === null) {
        return null; // Loading
    }

    if (!hasCredentials) {
        // `/s/<token>` and `/o/<token>` (exactly two segments) match
        // `(home)/[regularApp]/[view]` inside this tree (expo-router ranks it
        // ahead of their top-level deep catch-alls), but they render signed
        // out by design. Render them here, outside withServerDatabase (which
        // renders null until a server row exists — a fresh anonymous browser
        // has none). Longer paths match their own routes and never reach here.
        const anonymous = pathname?.match(/^\/(s|o)\/([^/]+)\/?$/);
        if (anonymous) {
            return anonymous[1] === 's' ? <PublicLink token={anonymous[2]} /> : <OcmLink />;
        }
        const redirectUrl = pathname && pathname !== '/' ? pathname : undefined;
        return <Redirect href={redirectUrl ? {pathname: '/(logged_out)', params: {redirectUrl}} : '/(logged_out)'} />;
    }

    return <AuthenticatedStackWithDatabase />;
}
