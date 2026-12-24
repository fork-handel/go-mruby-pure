import {useEffect, useState} from 'react';
import {Uniwind} from 'uniwind';

import {hideBootSplash} from '@/lib/boot_splash';
import {themeName} from '@/lib/wopi/theme';
import type {Store} from '@/types/wopi';

const NOT_AUTHORIZED = 'Not authorized: no access token. Open this file from the host app.';

/** The launch's session: the file and the token the host handed over, kept by the middleware under the id in `?s=`. */
async function fetchStore(): Promise<Store> {
    const id = new URLSearchParams(location.search).get('s');
    if (!id) throw new Error(NOT_AUTHORIZED);
    const res = await fetch(`/session/${encodeURIComponent(id)}`);
    if (!res.ok) {
        throw new Error('Not authorized: this launch is not known to the app.');
    }
    return res.json();
}

/** Loads the session of this launch, themes the page like the host and lifts the boot spinner. Without a session there is nothing to open. */
export function useSession() {
    const [store, setStore] = useState<Store>();
    const [error, setError] = useState('');

    useEffect(() => {
        fetchStore()
            .then((loaded) => {
                Uniwind.setTheme(themeName(loaded.uiDefaults));
                setStore(loaded);
            })
            .catch((e: Error) => setError(e.message))
            .finally(hideBootSplash);
    }, []);

    return {store, error};
}
