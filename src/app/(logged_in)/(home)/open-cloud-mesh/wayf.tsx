import {useCallback, useEffect, useMemo, useState} from 'react';
import {Linking} from 'react-native';
import GtkEntry from '@plaatfm/ui/GtkEntry';
import NoContentMessage from '@/components/NoContentMessage';
import GtkBox from '@plaatfm/ui/GtkBox';
import GtkLabel from '@plaatfm/ui/GtkLabel';
import GtkButton from '@plaatfm/ui/GtkButton';
import {getActiveServerUrl} from '@plaatfm/core/queries/app/servers';
import {discoverScienceMeshProvider, fetchScienceMeshFederations} from '@plaatfm/core/commands/remote/sciencemesh';
import type {ScienceMeshDirectoryService, ScienceMeshDirectoryServer} from '@plaatfm/core/client/rest/sciencemesh';

export default function OcmWayf() {
    const [query, setQuery] = useState('');
    const [federations, setFederations] = useState<ScienceMeshDirectoryService[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | undefined>();
    const [busyDomain, setBusyDomain] = useState<string | undefined>();

    useEffect(() => {
        const run = async () => {
            const serverUrl = await getActiveServerUrl();
            if (!serverUrl) {
                setError('No active server.');
                setLoading(false);
                return;
            }
            try {
                setError(undefined);
                const {federations: list, error: fetchError} = await fetchScienceMeshFederations(serverUrl);
                if (fetchError) throw fetchError;
                setFederations(Array.isArray(list) ? list : []);
            } catch (e) {
                setError(e instanceof Error ? e.message : 'Failed to load providers');
            } finally {
                setLoading(false);
            }
        };
        void run();
    }, []);

    const servers = useMemo(() => {
        const q = query.trim().toLowerCase();
        const all: ScienceMeshDirectoryServer[] = federations.flatMap((f) => f.servers ?? []);
        if (!q) return all;
        return all.filter((s) => s.displayName?.toLowerCase().includes(q) || s.url?.toLowerCase().includes(q));
    }, [federations, query]);

    const pick = useCallback(async (server: ScienceMeshDirectoryServer) => {
        const serverUrl = await getActiveServerUrl();
        if (!serverUrl) {
            setError('No active server.');
            return;
        }
        setBusyDomain(server.url);
        setError(undefined);
        try {
            const {discovery: res, error: discoverError} = await discoverScienceMeshProvider(serverUrl, server.url);
            if (discoverError) throw discoverError;
            const target = res?.inviteAcceptDialog || server.inviteAcceptDialog;
            if (target) {
                await Linking.openURL(target);
            } else {
                setError('Provider did not return an invite dialog URL.');
            }
        } catch (e) {
            setError(e instanceof Error ? e.message : 'Failed to discover provider');
        } finally {
            setBusyDomain(undefined);
        }
    }, []);

    return (
        <GtkBox className='flex-1 p-4'>
            <GtkEntry
                value={query}
                onChangeText={setQuery}
                placeholder='Search providers'
                accessibilityLabel='Search providers'
                className='mb-4 border px-3 py-2'
            />
            {error ? <GtkLabel className='mb-3'>{error}</GtkLabel> : null}
            {loading ? (
                <GtkLabel className=''>Loading providers…</GtkLabel>
            ) : servers.length === 0 ? (
                <NoContentMessage icon='cloud-off' message='No providers match your search' />
            ) : (
                <GtkBox className='gap-2'>
                    {servers.map((server) => (
                        <GtkButton
                            key={server.url}
                            onPress={() => void pick(server)}
                            disabled={busyDomain === server.url}
                            accessibilityRole='button'
                            className='items-start p-4'
                        >
                            <GtkLabel className=''>{server.displayName || server.url}</GtkLabel>
                            <GtkLabel className=''>{server.url}</GtkLabel>
                        </GtkButton>
                    ))}
                </GtkBox>
            )}
        </GtkBox>
    );
}
