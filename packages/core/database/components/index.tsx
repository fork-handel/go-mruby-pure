import {DatabaseProvider} from '@nozbe/watermelondb/react';
import React, {type ComponentType, type ReactNode, useEffect, useMemo, useState} from 'react';

import {PortalBridgeContext} from '@plaatfm/ui/PortalBridge';
import ServerProvider from '@plaatfm/core/context/server';
import ThemeProvider from '@plaatfm/core/context/theme';
import DatabaseManager from '@plaatfm/core/database/manager';
import {subscribeActiveServers} from '@plaatfm/core/database/subscription/servers';
import {secureGetFromRecord} from '@plaatfm/core/utils/types';
import {logDebug} from '@plaatfm/core/utils/log';

import type {Database} from '@nozbe/watermelondb';
import type ServersModel from '@plaatfm/core/database/models/app/servers';
import type {PersistenceFlag} from '@plaatfm/core/database/models/app/servers';

type State = {
    database: Database;
    serverUrl: string;
    serverDisplayName: string;
    persistenceFlag: PersistenceFlag;
};

export function withServerDatabase<T extends React.JSX.IntrinsicAttributes>(
    Component: ComponentType<T>,
): ComponentType<T> {
    return function ServerDatabaseComponent(props: T) {
        const [state, setState] = useState<State | undefined>();

        const observer = (servers: ServersModel[]) => {
            logDebug('withServerDatabase: server rows', servers?.length ?? 0);
            const server = servers?.length
                ? servers.reduce((a, b) => (b.lastActiveAt > a.lastActiveAt ? b : a))
                : undefined;

            if (server) {
                const database = secureGetFromRecord(DatabaseManager.serverDatabases, server.url)?.database;
                logDebug('withServerDatabase: selected server', server.url, Boolean(database));

                if (database) {
                    setState({
                        database,
                        serverUrl: server.url,
                        serverDisplayName: server.displayName,
                        persistenceFlag: server.persistenceFlag,
                    });
                }
            } else {
                setState(undefined);
            }
        };

        useEffect(() => {
            const subscription = subscribeActiveServers(observer);

            return () => {
                subscription?.unsubscribe();
            };
        }, []);

        // Popovers portal into a host above these providers; hand them a wrapper that
        // restores the database/server context for whatever they render.
        const bridge = useMemo(() => {
            if (!state) return undefined;
            const {database, serverUrl, serverDisplayName} = state;
            return function Bridge({children}: {children: ReactNode}) {
                return (
                    <DatabaseProvider database={database}>
                        <ServerProvider server={{displayName: serverDisplayName, url: serverUrl}}>
                            {children}
                        </ServerProvider>
                    </DatabaseProvider>
                );
            };
        }, [state]);

        if (!state?.database || !bridge) {
            return null;
        }

        logDebug('withServerDatabase: rendering providers', state.serverUrl);

        // Flip the key when the adapter changes (on-disk <-> in-memory) so React unmounts and
        // remounts the subtree; withObservables uses empty triggerProps and only binds to the
        // database at mount, so without a remount it would stay subscribed to the dropped instance.
        const dbKey = state.persistenceFlag === 'zero-persistence' ? `${state.serverUrl}.mem` : state.serverUrl;

        return (
            <DatabaseProvider database={state.database} key={dbKey}>
                <ServerProvider server={{displayName: state.serverDisplayName, url: state.serverUrl}}>
                    <ThemeProvider database={state.database}>
                        <PortalBridgeContext.Provider value={bridge}>
                            <Component {...props} />
                        </PortalBridgeContext.Provider>
                    </ThemeProvider>
                </ServerProvider>
            </DatabaseProvider>
        );
    };
}
