import {useCallback, useState} from 'react';
import GtkEntry from '@plaatfm/ui/GtkEntry';
import GtkBox from '@plaatfm/ui/GtkBox';
import GtkLabel from '@plaatfm/ui/GtkLabel';
import GtkButton from '@plaatfm/ui/GtkButton';
import {getActiveServerUrl} from '@plaatfm/core/queries/app/servers';
import {acceptScienceMeshInvite} from '@plaatfm/core/commands/remote/sciencemesh';

export default function IncomingInvitations() {
    const [inviteToken, setInviteToken] = useState('');
    const [providerDomain, setProviderDomain] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState<string | undefined>();
    const [success, setSuccess] = useState(false);

    const accept = useCallback(async () => {
        const serverUrl = await getActiveServerUrl();
        if (!serverUrl) {
            setError('No active server.');
            return;
        }
        setSubmitting(true);
        setError(undefined);
        setSuccess(false);
        try {
            const {error: acceptError} = await acceptScienceMeshInvite(
                serverUrl,
                inviteToken.trim(),
                providerDomain.trim(),
            );
            if (acceptError) throw acceptError;
            setSuccess(true);
            setInviteToken('');
            setProviderDomain('');
        } catch (e) {
            setError(e instanceof Error ? e.message : 'Failed to accept invitation');
        } finally {
            setSubmitting(false);
        }
    }, [inviteToken, providerDomain]);

    const canSubmit = inviteToken.trim().length > 0 && providerDomain.trim().length > 0 && !submitting;

    return (
        <GtkBox className='p-4'>
            <GtkLabel className='mb-2'>Accept invitation</GtkLabel>
            <GtkLabel className='mb-3'>
                Enter the invite token and the provider domain of the user who invited you.
            </GtkLabel>
            <GtkEntry
                value={inviteToken}
                onChangeText={setInviteToken}
                placeholder='Invite token'
                accessibilityLabel='Invite token'
                className='mb-2 border px-3 py-2'
            />
            <GtkEntry
                value={providerDomain}
                onChangeText={setProviderDomain}
                placeholder='Provider domain (e.g. cloud.example.com)'
                accessibilityLabel='Provider domain'
                className='mb-2 border px-3 py-2'
            />
            {error ? <GtkLabel className='mb-2'>{error}</GtkLabel> : null}
            {success ? <GtkLabel className='mb-2'>Invitation accepted.</GtkLabel> : null}
            <GtkButton
                disabled={!canSubmit}
                onPress={() => void accept()}
                accessibilityRole='button'
                className='self-start px-4 py-2'
            >
                <GtkLabel className={canSubmit ? '' : ''}>{submitting ? 'Accepting…' : 'Accept invitation'}</GtkLabel>
            </GtkButton>
        </GtkBox>
    );
}
