import SuccessView from '@/screens/logged_out/SuccessView';
import {Screens} from '@plaatfm/core/constants';
import {usePropsFromParams} from '@/hooks/props_from_params';
import {navigateToPath, navigateToScreen} from '@plaatfm/core/utils/navigation';

export default function SuccessRoute() {
    const {redirectUrl} = usePropsFromParams<{redirectUrl?: string}>();
    return (
        <SuccessView
            onContinue={() => {
                if (redirectUrl) {
                    navigateToPath(redirectUrl);
                } else {
                    navigateToScreen(Screens.HOME, undefined, true);
                }
            }}
            onBack={() => navigateToScreen(Screens.SERVER, redirectUrl ? {redirectUrl} : undefined, true)}
        />
    );
}
