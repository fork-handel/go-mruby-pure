import {useLocalSearchParams} from 'expo-router';

import PublicLinkUpload from '@/screens/logged_in/files/PublicLinkUpload';
import {usePropsFromParams} from '@/hooks/props_from_params';
import {useServerUrl} from '@plaatfm/core/context/server';

/**
 * The authenticated upload route. The UI lives in PublicLinkUpload so the
 * anonymous `/s/:token` resolver can render the same drop zone.
 */
export default function UploadWithToken() {
    const {token = ''} = useLocalSearchParams<{token: string}>();
    const {password} = usePropsFromParams<{password?: string}>();
    const serverUrl = useServerUrl();

    return <PublicLinkUpload serverUrl={serverUrl} token={token} password={password} />;
}
