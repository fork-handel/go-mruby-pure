import {useEffect, useState} from 'react';
import {Linking} from 'react-native';
import {resolveWebfinger} from '@/actions/remote/webfinger';
import {useServerUrl} from '@/context/server';
import GtkBox from '@/components/adw/GtkBox';
import GtkLabel from '@/components/adw/GtkLabel';
import {getFullErrorMessage} from '@/utils/errors';
import {logError} from '@/utils/log';

const OPENCLOUD_REL = 'http://webfinger.opencloud/rel/server-instance';

/**
 * Ported from web-app-webfinger/src/views/Resolve.vue +
 * discovery/webfingerDiscovery.ts. `GET <server>/.well-known/webfinger
 * ?resource=<server>` — not in src/api/** (out of scope for this port), so
 * this calls it directly with the same server/auth headers the per-server
 * client uses (replaces the deleted global apiConfig()/authHeaders() helpers).
 * Multi-instance results aren't handled (same limitation as web): the first
 * `server-instance` link wins.
 */
export default function Resolve() {
    const serverUrl = useServerUrl();
    const [hasError, setHasError] = useState(false);

    useEffect(() => {
        if (!serverUrl) {
            setHasError(true);
            return;
        }
        let cancelled = false;
        resolveWebfinger(serverUrl)
            .then(({links, error}) => {
                if (cancelled) return;
                if (error) throw error;
                const target = links?.find((l) => l.rel === OPENCLOUD_REL);
                if (!target) {
                    setHasError(true);
                    return;
                }
                Linking.openURL(target.href);
            })
            .catch((e) => {
                if (cancelled) return;
                logError('webfinger resolve failed', getFullErrorMessage(e));
                setHasError(true);
            });
        return () => {
            cancelled = true;
        };
    }, [serverUrl]);

    return (
        <GtkBox className='flex-1 items-center justify-center p-8'>
            <GtkBox className='w-full max-w-sm items-center gap-2 p-6'>
                <GtkLabel className=''>{hasError ? 'Sorry!' : 'One moment please…'}</GtkLabel>
                <GtkLabel className='text-center'>
                    {hasError ? 'We could not resolve the destination.' : 'You are being redirected.'}
                </GtkLabel>
            </GtkBox>
        </GtkBox>
    );
}
