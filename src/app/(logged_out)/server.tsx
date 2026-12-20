import ServerView from '@/components/logged-out/ServerView';
import {Screens} from '@/constants';
import {usePropsFromParams} from '@/hooks/props_from_params';
import {navigateToScreen} from '@/utils/navigation';

type Params = {redirectUrl?: string; server?: string};

export default function ServerRoute() {
    const {redirectUrl, server} = usePropsFromParams<Params>();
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
