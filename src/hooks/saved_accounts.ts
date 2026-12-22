import {useEffect, useState} from 'react';
import {distinctUntilChanged, switchMap} from 'rxjs';

import {observeAllServers} from '@plaatfm/core/queries/app/servers';
import {getServerCredentials} from '@plaatfm/core/utils/credentials';

/** A server this device holds a saved sign-in for (linux: AccountManager#accounts). */
export type SavedAccount = {serverUrl: string; displayName: string};

/** A server row as the account lists need it. */
type ServerRow = {url: string; displayName: string};

const savedAccounts = async (servers: ServerRow[]): Promise<SavedAccount[]> => {
    const withCredentials = (
        await Promise.all(
            servers.map(async (server) => ({
                server,
                credential: await getServerCredentials(server.url),
            })),
        )
    ).filter(({credential}) => credential);

    return withCredentials.map(({server}) => ({
        serverUrl: server.url,
        displayName: server.displayName,
    }));
};

/**
 * Every server row that still has a keychain credential, keyed by URL.
 * The app database is the source of truth for the list (`observeAllServers`);
 * the keychain decides whether a row is a usable account (a row can outlive
 * its credential). `switchMap` drops a slower older keychain read, so
 * out-of-order emissions cannot overwrite a newer list.
 */
export function useSavedAccounts(): SavedAccount[] {
    const [accounts, setAccounts] = useState<SavedAccount[]>([]);

    useEffect(() => {
        const subscription = observeAllServers()
            .pipe(
                switchMap(savedAccounts),
                distinctUntilChanged(
                    (a, b) =>
                        a.length === b.length &&
                        a.every(
                            (account, i) =>
                                account.serverUrl === b[i].serverUrl && account.displayName === b[i].displayName,
                        ),
                ),
            )
            .subscribe(setAccounts);

        return () => subscription.unsubscribe();
    }, []);

    return accounts;
}
