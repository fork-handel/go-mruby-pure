import type {Database} from '@nozbe/watermelondb';
import {DatabaseProvider} from '@nozbe/watermelondb/react';
import {type ReactNode, useEffect, useState} from 'react';

import DatabaseManager from '@/database/manager';

type Props = {
    dbKey: string;
    children: ReactNode;
    fallback?: ReactNode;
};

/**
 * Initializes the SQLite-backed WatermelonDB instance for `dbKey` via DatabaseManager
 * and wraps descendants in DatabaseProvider so components can use withDatabase / withObservables.
 */
export function AppDatabaseProvider({dbKey, children, fallback = null}: Props) {
    const [database, setDatabase] = useState<Database | undefined>(() => DatabaseManager.databases[dbKey]?.database);

    useEffect(() => {
        let active = true;
        const cached = DatabaseManager.databases[dbKey]?.database;
        if (cached) {
            setDatabase(cached);
            return;
        }

        DatabaseManager.initDatabase(dbKey)
            .then(({database: db}) => {
                if (active) setDatabase(db);
            })
            .catch((error) => {
                console.error('Database initialization failed', error);
            });

        return () => {
            active = false;
        };
    }, [dbKey]);

    if (!database) {
        return <>{fallback}</>;
    }

    return (
        <DatabaseProvider database={database} key={dbKey}>
            {children}
        </DatabaseProvider>
    );
}
