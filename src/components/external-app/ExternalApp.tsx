import {useEffect, useRef, useState} from 'react';
import AdwSpinner from '@plaatfm/ui/AdwSpinner';
import AdwStatusPage from '@plaatfm/ui/AdwStatusPage';
import GtkBox from '@plaatfm/ui/GtkBox';
import ExternalAppFrame from '@/components/external-app/ExternalAppFrame';

import type {IconName} from '@plaatfm/ui/GtkImage';
import type {ExternalAppSession} from '@/components/external-app/form';

type Props = {
    /** Keys the channel, so anything can reach this app while it is mounted. */
    appId: string;
    name: string;
    /** The command that opens it: a regular app's /open, or the app provider's /app/launch for a file. */
    open: () => Promise<{session: ExternalAppSession} | {error: unknown}>;
    /** The app's own view, carried on the route a contributed entry points at. */
    view?: string;
    allow?: string;
    icon?: IconName;
};

/** Re-open at half the token's life, so a mounted app never runs out. */
const SAFETY = 0.5;
const MIN_DELAY_MS = 30_000;

/**
 * An external app: opened through its command, re-opened before its token
 * runs out, and shown in a frame. The frame is built from the first session;
 * a re-open hands the fresh token to the running app instead of reloading it.
 */
export default function ExternalApp({appId, name, open, view, allow, icon}: Props) {
    const [session, setSession] = useState<ExternalAppSession>();
    const [error, setError] = useState<unknown>();
    const openRef = useRef(open);
    openRef.current = open;

    useEffect(() => {
        let cancelled = false;
        let timer: ReturnType<typeof setTimeout> | undefined;
        setSession(undefined);
        setError(undefined);

        const run = async () => {
            const result = await openRef.current();
            if (cancelled) return;
            if ('error' in result) {
                setError(result.error);
                return;
            }
            setSession(result.session);
            const remaining = result.session.expiresAt - Date.now();
            timer = setTimeout(() => void run(), Math.max(MIN_DELAY_MS, remaining * SAFETY));
        };

        void run();

        return () => {
            cancelled = true;
            if (timer) clearTimeout(timer);
        };
    }, [appId]);

    if (!session) {
        return (
            <GtkBox className='size-full items-center justify-center gap-2 p-8'>
                {error ? (
                    <AdwStatusPage
                        icon='triangle-alert'
                        title={name}
                        description={(error as Error).message ?? String(error)}
                    />
                ) : (
                    <AdwSpinner />
                )}
            </GtkBox>
        );
    }

    return <ExternalAppFrame {...session} appId={appId} name={name} view={view} allow={allow} icon={icon} />;
}
