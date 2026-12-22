// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {MM_TABLES} from '@plaatfm/core/constants/database';
import {transformUserRecord} from '@plaatfm/core/database/operator/server_data_operator/transformers/user';
import {getUniqueRawsBy} from '@plaatfm/core/database/operator/utils/general';
import {logWarning} from '@plaatfm/core/utils/log';

import type ServerDataOperatorBase from '@plaatfm/core/database/operator/server_data_operator/handlers';
import type {Constructor} from '@plaatfm/core/database/operator/server_data_operator/types';
import type UserModel from '@plaatfm/core/database/models/server/user';

export interface UserHandlerMix {
    handleUsers: ({users, prepareRecordsOnly}: HandleUsersArgs) => Promise<UserModel[]>;
}

export type HandleUsersArgs = {
    users?: Record<string, any>[];
    prepareRecordsOnly?: boolean;
};

const {USER} = MM_TABLES.SERVER;

const UserHandler = <TBase extends Constructor<ServerDataOperatorBase>>(superclass: TBase) =>
    class extends superclass {
        handleUsers = async ({users, prepareRecordsOnly = true}: HandleUsersArgs): Promise<UserModel[]> => {
            if (!users?.length) {
                logWarning('An empty or undefined "users" array has been passed to the handleUsers method');
                return [];
            }

            const createOrUpdateRawValues = getUniqueRawsBy({raws: users, key: 'id'}).map((r) => ({
                ...r,
                id: r.id ?? r.remote_id,
            }));

            return this.handleRecords(
                {
                    fieldName: 'id',
                    transformer: transformUserRecord,
                    createOrUpdateRawValues,
                    tableName: USER,
                    prepareRecordsOnly,
                },
                'handleUsers',
            ) as Promise<UserModel[]>;
        };
    };

export default UserHandler;
