import SuccessView from '@/components/logged-out/SuccessView';
import {Screens} from '@/constants';
import {usePropsFromParams} from '@/hooks/props_from_params';
import {navigateToPath, navigateToScreen} from '@/utils/navigation';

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
