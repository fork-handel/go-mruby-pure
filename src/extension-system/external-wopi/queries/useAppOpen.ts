import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';

import {openInApp} from '@/extension-system/external-wopi/api/openWopiApp';
import {useServerUrl} from '@/context/server';

import type {OpenedInApp} from '@/extension-system/external-wopi/api/openWopiApp';

/**
 * The WOPI session for `resource` in the external app `appName`. The token on
 * it is short-lived, so this re-opens at half its life the way
 * useIframeAppUrl does; a WOPI frame picks the new one up on its own
 * refresh, and a remount gets a fresh session either way.
 */
const SAFETY = 0.5;
const DEFAULT_TTL_MS = 10 * 60_000;

export function useAppOpen(appName: string | undefined, fileId: string | undefined) {
    const serverUrl = useServerUrl();
    const [data, setData] = useState<OpenedInApp | undefined>(undefined);
    const [error, setError] = useState<unknown>(null);
    const [isPending, setIsPending] = useState<boolean>(false);
    const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
    const dataRef = useRef<OpenedInApp | undefined>(undefined);

    const load = useCallback(async (): Promise<OpenedInApp | undefined> => {
        if (!serverUrl || !appName || !fileId) {
            dataRef.current = undefined;
            setData(undefined);
            setError(null);
            setIsPending(false);
            return undefined;
        }
        if (!dataRef.current) {
            setIsPending(true);
        }
        setError(null);
        try {
            const res = await openInApp(serverUrl, fileId, appName);
            dataRef.current = res;
            setData(res);
            return res;
        } catch (e) {
            setError(e);
            return undefined;
        } finally {
            setIsPending(false);
        }
    }, [appName, fileId, serverUrl]);

    useEffect(() => {
        let cancelled = false;
        dataRef.current = undefined;
        setData(undefined);
        setError(null);

        const run = async () => {
            if (timer.current) {
                clearTimeout(timer.current);
            }
            const res = await load();
            if (cancelled) {
                return;
            }
            const ttl = Number(res?.form_parameters?.access_token_ttl);
            // The TTL is unix milliseconds, not a duration.
            const remaining = ttl ? ttl - Date.now() : DEFAULT_TTL_MS;
            const delay = Math.max(60_000, remaining * SAFETY);
            timer.current = setTimeout(run, delay);
        };

        run();

        return () => {
            cancelled = true;
            if (timer.current) {
                clearTimeout(timer.current);
            }
        };
    }, [load]);

    return {data, isPending, error};
}
