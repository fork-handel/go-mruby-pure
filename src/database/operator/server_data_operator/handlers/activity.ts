// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {MM_TABLES} from '@/constants/database';
import {transformActivityRecord} from '@/database/operator/server_data_operator/transformers/activity';
import {getUniqueRawsBy} from '@/database/operator/utils/general';
import {logWarning} from '@/utils/log';

import type ServerDataOperatorBase from '@/database/operator/server_data_operator/handlers';
import type {Constructor} from '@/database/operator/server_data_operator/types';
import type ActivityModel from '@/database/models/server/activity';

export interface ActivityHandlerMix {
    handleActivities: ({activities, prepareRecordsOnly}: HandleActivitiesArgs) => Promise<ActivityModel[]>;
}

export type HandleActivitiesArgs = {
    activities?: Record<string, any>[];
    prepareRecordsOnly?: boolean;
};

const {ACTIVITY} = MM_TABLES.SERVER;

const ActivityHandler = <TBase extends Constructor<ServerDataOperatorBase>>(superclass: TBase) =>
    class extends superclass {
        handleActivities = async ({
            activities,
            prepareRecordsOnly = true,
        }: HandleActivitiesArgs): Promise<ActivityModel[]> => {
            if (!activities?.length) {
                logWarning('An empty or undefined "activities" array has been passed to the handleActivities method');
                return [];
            }

            const createOrUpdateRawValues = getUniqueRawsBy({raws: activities, key: 'id'}).map((r) => ({
                ...r,
                id: r.id ?? r.activity_id,
            }));

            return this.handleRecords(
                {
                    fieldName: 'id',
                    transformer: transformActivityRecord,
                    createOrUpdateRawValues,
                    tableName: ACTIVITY,
                    prepareRecordsOnly,
                },
                'handleActivities',
            ) as Promise<ActivityModel[]>;
        };
    };

export default ActivityHandler;
