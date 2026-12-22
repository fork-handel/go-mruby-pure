// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {prepareDeleteGroup, queryAllGroups} from '@plaatfm/core/queries/servers/group';

import type ServerDataOperator from '@plaatfm/core/database/operator/server_data_operator';
import type {Group} from '@plaatfm/core/client/rest/types';
import type {Model} from '@nozbe/watermelondb';

type PrepareEntryModelsForDeletionArgs = {
    operator: ServerDataOperator;
    groups?: Group[];
    /** Whether the groups fetch ran to completion (vs. errored/partial). */
    groupsFetchComplete?: boolean;
};

/**
 * Local counterpart of mattermost-mobile's `prepareEntryModelsForDeletion`
 * (refs/mattermost-mobile/app/queries/servers/entry.ts): rows the completed
 * entry fetch no longer reports are prepared for deletion. Groups have no
 * realtime delete event (OpenCloud's SSE carries none), so this entry-time
 * diff is their only convergence path.
 */
export async function prepareEntryModelsForDeletion({
    operator,
    groups,
    groupsFetchComplete,
}: PrepareEntryModelsForDeletionArgs): Promise<Array<Promise<Model[]>>> {
    const modelPromises: Array<Promise<Model[]>> = [];
    const {database} = operator;

    if (groupsFetchComplete && groups) {
        const fetchedIds = new Set(groups.map((g) => g.id));
        const existing = await queryAllGroups(database).fetch();
        const stale = existing.filter((g) => !fetchedIds.has(g.id));
        for (const group of stale) {
            modelPromises.push(prepareDeleteGroup(group));
        }
    }

    return modelPromises;
}
