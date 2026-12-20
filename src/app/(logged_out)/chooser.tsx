import ChooserView from '@/components/logged-out/ChooserView';
import {Screens} from '@/constants';
import {usePropsFromParams} from '@/hooks/props_from_params';
import {navigateToScreen} from '@/utils/navigation';
import {getOriginServerUrl} from '@/utils/origin_server';

/** The initial view: logo, saved accounts or a sign-in button. */
export default function ChooserRoute() {
    const {redirectUrl} = usePropsFromParams<{redirectUrl?: string}>();
    const originServer = getOriginServerUrl();
    return (
        <ChooserView
            redirectUrl={redirectUrl}
            onUseDifferent={() =>
                originServer
                    ? // What the server screen does with the server it is given (server.tsx).
                      navigateToScreen(Screens.SSO, {server: originServer, ...(redirectUrl ? {redirectUrl} : {})})
                    : navigateToScreen(Screens.SERVER, redirectUrl ? {redirectUrl} : undefined)
            }
        />
    );
}
