import {useLocalSearchParams} from 'expo-router';
import InvitationAcceptanceModal from '@/screens/logged_in/ocm/InvitationAcceptanceModal';

export default function OcmAcceptInvite() {
    const {token, providerDomain} = useLocalSearchParams<{token?: string; providerDomain?: string}>();
    return <InvitationAcceptanceModal token={token} providerDomain={providerDomain} />;
}
