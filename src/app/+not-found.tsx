import {Link, Redirect, usePathname} from 'expo-router';

import {useHasCredentials} from '@/hooks/use_has_credentials';
import NoContentMessage from '@/components/NoContentMessage';
import GtkBox from '@/components/adw/GtkBox';
import GtkButton from '@/components/adw/GtkButton';
import GtkLabel from '@/components/adw/GtkLabel';

/**
 * Port of pages/notFound.vue. No bundled 404 illustration, so this keeps
 * NoContentMessage's icon glyph. The CTA targets the personal space
 * directly: bare `/files` resolves to the `[iframeApp]` catch-all, which
 * renders this page again for the unknown app id `files`.
 */
function NotFoundContent() {
    return (
        <GtkBox className='h-full flex-1' testID='not_found.screen'>
            <NoContentMessage icon='search' message='404' callToAction='The page you are looking for does not exist'>
                <Link href='/files/spaces/personal' asChild>
                    <GtkButton accessibilityRole='button' className='mt-4 items-center p-3' testID='Go to files'>
                        <GtkLabel className=''>Go to files</GtkLabel>
                    </GtkButton>
                </Link>
            </NoContentMessage>
        </GtkBox>
    );
}

/**
 * Credential gate, mirroring `(logged_in)/_layout.tsx`: this root page sits
 * outside that layout, so an unknown address with three or more segments
 * (which matches no route under `(logged_in)`) would otherwise show the 404
 * to a signed-out visitor instead of the sign-in screen first (specs/11.3,
 * specs/10.5). Signed out, redirect to the chooser with the address preserved
 * as `redirectUrl`, exactly as the `(logged_in)` gate does; signed in, show
 * the 404 page. The GTK shell reports credentials present, so it never
 * routes to `(logged_out)`.
 */
export default function NotFound() {
    const hasCredentials = useHasCredentials();
    const pathname = usePathname();

    if (hasCredentials === null) {
        return null; // Loading
    }

    if (!hasCredentials) {
        const redirectUrl = pathname && pathname !== '/' ? pathname : undefined;
        return <Redirect href={redirectUrl ? {pathname: '/(logged_out)', params: {redirectUrl}} : '/(logged_out)'} />;
    }

    return <NotFoundContent />;
}
