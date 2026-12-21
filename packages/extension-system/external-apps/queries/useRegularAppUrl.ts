import {useEffect, useRef, useState} from 'react';
import type {RegularApp} from '@plaatfm/extension-system/external-apps/regularApps_store';
import {resolveRegularAppUrl} from '@plaatfm/extension-system/external-apps/regularApps_store';
import {openRegularApp} from '@plaatfm/extension-system/external-apps/api/openRegularApp';
import {useServerUrl} from '@/context/server';

export type RegularAppOpen = {
    url: string;
    accessToken: string;
    expiresAt: number;
};

/** Re-open at half the token's life, so a mounted app never runs out. */
const SAFETY = 0.5;

/**
 * The app's url with a token on it, and the token itself. An iframe's document
 * request carries no header, so the url is the only way in -- the same url is
 * the WebView's source on native. Refetching re-opens the app; on web the fresh
 * token is posted into the live frame, so only native reloads.
 */
export function useRegularAppUrl(app: RegularApp | undefined): RegularAppOpen | undefined {
    const serverUrl = useServerUrl();
    const [data, setData] = useState<RegularAppOpen | undefined>(undefined);
    const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
    const generation = useRef(0);

    useEffect(() => {
        if (timer.current) {
            clearTimeout(timer.current);
            timer.current = undefined;
        }
        generation.current += 1;
        const gen = generation.current;

        setData(undefined);
        if (!app || !serverUrl) {
            return;
        }

        let cancelled = false;

        const load = async () => {
            try {
                const opened = await openRegularApp(serverUrl, app.id);
                if (cancelled || gen !== generation.current) {
                    return;
                }
                const url = new URL(
                    resolveRegularAppUrl({...app, url: opened.app_url}, serverUrl),
                    serverUrl || undefined,
                );
                url.searchParams.set('access_token', opened.access_token);
                const next: RegularAppOpen = {
                    url: url.toString(),
                    accessToken: opened.access_token,
                    expiresAt: opened.access_token_ttl,
                };
                setData(next);
                const delay = Math.max(30_000, (next.expiresAt - Date.now()) * SAFETY);
                timer.current = setTimeout(() => {
                    void load();
                }, delay);
            } catch {
                // retry: false (match previous behavior) — leave data as-is
            }
        };

        void load();

        return () => {
            cancelled = true;
            if (timer.current) {
                clearTimeout(timer.current);
                timer.current = undefined;
            }
        };
    }, [app?.id, serverUrl]);

    return data;
}
