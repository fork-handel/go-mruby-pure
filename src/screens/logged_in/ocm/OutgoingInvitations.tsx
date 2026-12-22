import {useCallback, useEffect, useState} from 'react';
import GtkBox from '@plaatfm/ui/GtkBox';
import GtkLabel from '@plaatfm/ui/GtkLabel';
import AdwStatusPage from '@plaatfm/ui/AdwStatusPage';
import GtkButton from '@plaatfm/ui/GtkButton';
import {getActiveServerUrl} from '@plaatfm/core/queries/app/servers';
import {fetchScienceMeshInvites, generateScienceMeshInvite} from '@plaatfm/core/commands/remote/sciencemesh';
import type {ScienceMeshInviteToken} from '@plaatfm/core/client/rest/sciencemesh';

export default function OutgoingInvitations() {
    const [tokens, setTokens] = useState<ScienceMeshInviteToken[]>([]);
    const [loading, setLoading] = useState(true);
    const [creating, setCreating] = useState(false);
    const [error, setError] = useState<string | undefined>();

    const load = useCallback(async () => {
        const serverUrl = await getActiveServerUrl();
        if (!serverUrl) {
            setError('No active server.');
            setLoading(false);
            return;
        }
        try {
            setError(undefined);
            const {invites: list, error: fetchError} = await fetchScienceMeshInvites(serverUrl);
            if (fetchError) throw fetchError;
            setTokens(Array.isArray(list) ? list : []);
        } catch (e) {
            setError(e instanceof Error ? e.message : 'Failed to load invites');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        void load();
    }, [load]);

    const createInvite = useCallback(async () => {
        const serverUrl = await getActiveServerUrl();
        if (!serverUrl) {
            setError('No active server.');
            return;
        }
        setCreating(true);
        try {
            setError(undefined);
            const {error: createError} = await generateScienceMeshInvite(serverUrl);
            if (createError) throw createError;
            await load();
        } catch (e) {
            setError(e instanceof Error ? e.message : 'Failed to create invite');
        } finally {
            setCreating(false);
        }
    }, [load]);

    return (
        <GtkBox className='p-4'>
            <GtkLabel className='mb-2'>Invite others</GtkLabel>
            <GtkLabel className='mb-3'>
                Generate an invite token to share with a user on another OpenCloud instance.
            </GtkLabel>
            {error ? <GtkLabel className='mb-2'>{error}</GtkLabel> : null}
            <GtkButton
                disabled={creating}
                onPress={() => void createInvite()}
                accessibilityRole='button'
                className='self-start px-4 py-2'
            >
                <GtkLabel className=''>{creating ? 'Creating…' : 'Create invite token'}</GtkLabel>
            </GtkButton>
            <GtkBox className='mt-4 gap-2'>
                {loading ? (
                    <GtkLabel className=''>Loading invites…</GtkLabel>
                ) : tokens.length === 0 ? (
                    <AdwStatusPage compact icon='mail' title='No invite tokens yet.' />
                ) : (
                    tokens.map((t) => (
                        <GtkBox key={t.token} className='p-3'>
                            <GtkLabel selectable className=''>
                                {t.token}
                            </GtkLabel>
                            {t.invite_link ? (
                                <GtkLabel selectable className='mt-1'>
                                    {t.invite_link}
                                </GtkLabel>
                            ) : null}
                            {t.description ? <GtkLabel className='mt-1'>{t.description}</GtkLabel> : null}
                        </GtkBox>
                    ))
                )}
            </GtkBox>
        </GtkBox>
    );
}
