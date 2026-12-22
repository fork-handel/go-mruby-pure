import {useEffect, useRef, useState} from 'react';
import GtkBox from '@plaatfm/ui/GtkBox';
import GtkLabel from '@plaatfm/ui/GtkLabel';
import GtkButton from '@plaatfm/ui/GtkButton';
import {Screens} from '@plaatfm/core/constants';
import {getActiveServerUrl} from '@plaatfm/core/queries/app/servers';
import {acceptScienceMeshInvite} from '@plaatfm/core/commands/remote/sciencemesh';
import {navigateToScreen} from '@plaatfm/core/utils/navigation';

export default function InvitationAcceptanceModal({token, providerDomain}: {token?: string; providerDomain?: string}) {
    const [status, setStatus] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle');
    const [error, setError] = useState<string | undefined>();
    const started = useRef(false);

    useEffect(() => {
        if (!token || !providerDomain || started.current) return;
        started.current = true;
        const run = async () => {
            const serverUrl = await getActiveServerUrl();
            if (!serverUrl) {
                setError('No active server.');
                setStatus('error');
                return;
            }
            setStatus('submitting');
            try {
                const {error: acceptError} = await acceptScienceMeshInvite(serverUrl, token, providerDomain);
                if (acceptError) throw acceptError;
                setStatus('success');
            } catch (e) {
                setError(e instanceof Error ? e.message : 'Failed to accept invitation');
                setStatus('error');
            }
        };
        void run();
    }, [token, providerDomain]);

    return (
        <GtkBox className='flex-1 items-center justify-center p-8'>
            <GtkBox className='w-full max-w-sm gap-3 p-6'>
                <GtkLabel className=''>Accept federation invitation</GtkLabel>
                {!token || !providerDomain ? (
                    <GtkLabel className=''>Missing required parameters: token and providerDomain.</GtkLabel>
                ) : status === 'submitting' || status === 'idle' ? (
                    <GtkLabel className=''>Accepting invitation from {providerDomain}…</GtkLabel>
                ) : status === 'success' ? (
                    <>
                        <GtkLabel className=''>Invitation from {providerDomain} accepted.</GtkLabel>
                        <GtkButton
                            onPress={() => navigateToScreen(Screens.OPEN_CLOUD_MESH, undefined, true)}
                            accessibilityRole='button'
                            className='self-start px-4 py-2'
                        >
                            <GtkLabel className=''>Go to connections</GtkLabel>
                        </GtkButton>
                    </>
                ) : (
                    <>
                        <GtkLabel className=''>{error ?? 'Failed to accept invitation.'}</GtkLabel>
                        <GtkButton
                            onPress={() => navigateToScreen(Screens.OPEN_CLOUD_MESH, undefined, true)}
                            accessibilityRole='button'
                            className='self-start px-4 py-2'
                        >
                            <GtkLabel className=''>Back</GtkLabel>
                        </GtkButton>
                    </>
                )}
            </GtkBox>
        </GtkBox>
    );
}
