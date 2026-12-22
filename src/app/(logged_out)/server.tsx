import {useEffect} from 'react';
import ServerView from '@/screens/logged_out/ServerView';
import {Screens} from '@plaatfm/core/constants';
import {usePropsFromParams} from '@/hooks/props_from_params';
import {navigateToScreen} from '@plaatfm/core/utils/navigation';
import {getOriginServerUrl} from '@/utils/origin_server';

type Params = {redirectUrl?: string; server?: string};

export default function ServerRoute() {
    const {redirectUrl, server} = usePropsFromParams<Params>();
    const originServer = getOriginServerUrl();

    // Served by the server it signs in to: there is nothing to ask for.
    useEffect(() => {
        if (originServer) {
            navigateToScreen(Screens.SSO, {server: originServer, ...(redirectUrl ? {redirectUrl} : {})}, true);
        }
    }, [originServer, redirectUrl]);

    if (originServer) return null;

    return (
        <ServerView
            initialServer={server}
            onConnected={(serverUrl) =>
                navigateToScreen(Screens.SSO, {
                    server: serverUrl,
                    ...(redirectUrl ? {redirectUrl} : {}),
                })
            }
        />
    );
}
