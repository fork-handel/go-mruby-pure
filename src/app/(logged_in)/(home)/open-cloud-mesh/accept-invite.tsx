import {useLocalSearchParams} from 'expo-router';
import InvitationAcceptanceModal from '@/components/logged_in/ocm/InvitationAcceptanceModal';

export default function OcmAcceptInvite() {
    const {token, providerDomain} = useLocalSearchParams<{token?: string; providerDomain?: string}>();
    return <InvitationAcceptanceModal token={token} providerDomain={providerDomain} />;
}
