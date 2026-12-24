import {useState} from 'react';

import useDidMount from '@plaatfm/ui/useDidMount';
import {getAllServerCredentials} from '@plaatfm/core/utils/credentials';
import {isShellHost} from '@plaatfm/core/auth/shell_auth';
import {logDebug, logError} from '@plaatfm/core/utils/log';

export function useHasCredentials(): boolean | null {
    // The GTK shell is the identity authority and shows its own sign-in UI
    // outside the webview, so the webview must never route to (logged_out).
    const shell = isShellHost();
    const [hasCredentials, setHasCredentials] = useState<boolean | null>(null);

    useDidMount(() => {
        if (shell) {
            return;
        }

        let mounted = true;
        async function checkAuth() {
            try {
                const credentials = await getAllServerCredentials();
                logDebug('useHasCredentials: found server credentials', credentials.length);
                if (mounted) {
                    setHasCredentials(credentials.length > 0);
                }
            } catch (error) {
                logError('[useHasCredentials]', error);
                if (mounted) {
                    setHasCredentials(false);
                }
            }
        }
        checkAuth();
        return () => {
            mounted = false;
        };
    });

    if (shell) {
        return true;
    }

    return hasCredentials;
}
