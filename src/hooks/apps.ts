import {useDatabase} from '@nozbe/watermelondb/react';
import {useEffect, useMemo, useState} from 'react';
import {distinctUntilChanged, map} from 'rxjs/operators';

import {internalClaims} from '@/extensions/claims';
import {fileClaims, observeServerApps} from '@plaatfm/core/queries/servers/apps';
import {iconClaimFor} from '@plaatfm/core/utils/file_claims';

import type {Resource} from '@plaatfm/core/client/rest/webdav';
import type {ApplicationFileExtension} from '@plaatfm/extension-system/types';

/** Every file type some app claims, kept current from the server's database. */
export function useFileClaims() {
    const database = useDatabase();
    const [claims, setClaims] = useState<ApplicationFileExtension[]>(internalClaims);

    useEffect(() => {
        const sub = observeServerApps(database).pipe(map(fileClaims), distinctUntilChanged()).subscribe(setClaims);
        return () => sub.unsubscribe();
    }, [database]);

    return claims;
}

/** The claim whose icon the file list should use for `resource`, if any. */
export function useIconClaim(resource: Resource) {
    const claims = useFileClaims();
    return useMemo(() => iconClaimFor(claims, resource), [claims, resource]);
}
