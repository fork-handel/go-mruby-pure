import {useCallback, useEffect, useState} from 'react';
import NoContentMessage from '@/components/NoContentMessage';
import GtkBox from '@plaatfm/ui/GtkBox';
import GtkLabel from '@plaatfm/ui/GtkLabel';
import GtkButton from '@plaatfm/ui/GtkButton';
import {getActiveServerUrl} from '@plaatfm/core/queries/app/servers';
import {deleteAcceptedScienceMeshUser, fetchAcceptedScienceMeshUsers} from '@plaatfm/core/commands/remote/sciencemesh';
import type {ScienceMeshRemoteUser} from '@plaatfm/core/client/rest/sciencemesh';

export default function ConnectionsPanel() {
    const [users, setUsers] = useState<ScienceMeshRemoteUser[]>([]);
    const [loading, setLoading] = useState(true);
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
            const {users: list, error: fetchError} = await fetchAcceptedScienceMeshUsers(serverUrl);
            if (fetchError) throw fetchError;
            setUsers(Array.isArray(list) ? list : []);
        } catch (e) {
            setError(e instanceof Error ? e.message : 'Failed to load connections');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        void load();
        const id = setInterval(() => {
            void load();
        }, 10000);
        return () => clearInterval(id);
    }, [load]);

    const remove = useCallback(
        async (user: ScienceMeshRemoteUser) => {
            const serverUrl = await getActiveServerUrl();
            if (!serverUrl) {
                setError('No active server.');
                return;
            }
            try {
                setError(undefined);
                const {error: removeError} = await deleteAcceptedScienceMeshUser(serverUrl, user.idp, user.user_id);
                if (removeError) throw removeError;
                await load();
            } catch (e) {
                setError(e instanceof Error ? e.message : 'Failed to remove connection');
            }
        },
        [load],
    );

    if (loading) {
        return (
            <GtkBox className='flex-1 items-center justify-center p-8'>
                <GtkLabel className=''>Loading connections…</GtkLabel>
            </GtkBox>
        );
    }

    if (users.length === 0 && !error) {
        return (
            <GtkBox className='flex-1'>
                <NoContentMessage icon='users' message='You have no sharing connections' />
            </GtkBox>
        );
    }

    return (
        <GtkBox className='flex-1 gap-3 p-4'>
            <GtkLabel className=''>Federated connections</GtkLabel>
            {error ? <GtkLabel className=''>{error}</GtkLabel> : null}
            {users.map((user) => (
                <GtkBox key={`${user.idp}:${user.user_id}`} className='flex-row items-center justify-between p-4'>
                    <GtkBox className='flex-1'>
                        <GtkLabel className=''>{user.display_name || user.user_id}</GtkLabel>
                        <GtkLabel className=''>
                            {user.mail || user.user_id}@{user.idp}
                        </GtkLabel>
                    </GtkBox>
                    <GtkButton onPress={() => void remove(user)} accessibilityRole='button' className='px-3 py-2'>
                        <GtkLabel className=''>Remove</GtkLabel>
                    </GtkButton>
                </GtkBox>
            ))}
        </GtkBox>
    );
}
