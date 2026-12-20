import ChooserView from '@/components/logged-out/ChooserView';
import {Screens} from '@/constants';
import {usePropsFromParams} from '@/hooks/props_from_params';
import {navigateToScreen} from '@/utils/navigation';

/** The initial view: logo, saved accounts or a sign-in button. */
export default function ChooserRoute() {
    const {redirectUrl} = usePropsFromParams<{redirectUrl?: string}>();
    return (
        <ChooserView
            redirectUrl={redirectUrl}
            onUseDifferent={() => navigateToScreen(Screens.SERVER, redirectUrl ? {redirectUrl} : undefined)}
        />
    );
}
