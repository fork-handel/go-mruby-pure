// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {MM_TABLES} from '@plaatfm/core/constants/database';
import {transformDriveRecord} from '@plaatfm/core/database/operator/server_data_operator/transformers/drive';
import {getUniqueRawsBy} from '@plaatfm/core/database/operator/utils/general';
import {logWarning} from '@plaatfm/core/utils/log';

import type ServerDataOperatorBase from '@plaatfm/core/database/operator/server_data_operator/handlers';
import type {Constructor} from '@plaatfm/core/database/operator/server_data_operator/types';
import type DriveModel from '@plaatfm/core/database/models/server/drive';

export interface DriveHandlerMix {
    handleDrives: ({drives, prepareRecordsOnly}: HandleDrivesArgs) => Promise<DriveModel[]>;
}

export type HandleDrivesArgs = {
    drives?: Record<string, any>[];
    prepareRecordsOnly?: boolean;
};

const {DRIVE} = MM_TABLES.SERVER;

const DriveHandler = <TBase extends Constructor<ServerDataOperatorBase>>(superclass: TBase) =>
    class extends superclass {
        handleDrives = async ({drives, prepareRecordsOnly = true}: HandleDrivesArgs): Promise<DriveModel[]> => {
            if (!drives?.length) {
                logWarning('An empty or undefined "drives" array has been passed to the handleDrives method');
                return [];
            }

            const createOrUpdateRawValues = getUniqueRawsBy({raws: drives, key: 'id'}).map((r) => ({
                ...r,
                id: r.id ?? r.drive_id,
            }));

            return this.handleRecords(
                {
                    fieldName: 'id',
                    transformer: transformDriveRecord,
                    createOrUpdateRawValues,
                    tableName: DRIVE,
                    prepareRecordsOnly,
                },
                'handleDrives',
            ) as Promise<DriveModel[]>;
        };
    };

export default DriveHandler;
