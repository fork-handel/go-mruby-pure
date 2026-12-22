// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {MM_TABLES} from '@plaatfm/core/constants/database';
import {transformShareRecord} from '@plaatfm/core/database/operator/server_data_operator/transformers/share';
import {getUniqueRawsBy} from '@plaatfm/core/database/operator/utils/general';
import {logWarning} from '@plaatfm/core/utils/log';

import type ServerDataOperatorBase from '@plaatfm/core/database/operator/server_data_operator/handlers';
import type {Constructor} from '@plaatfm/core/database/operator/server_data_operator/types';
import type ShareModel from '@plaatfm/core/database/models/server/share';

export interface ShareHandlerMix {
    handleShares: ({shares, prepareRecordsOnly}: HandleSharesArgs) => Promise<ShareModel[]>;
}

export type HandleSharesArgs = {
    shares?: Record<string, any>[];
    prepareRecordsOnly?: boolean;
};

const {SHARE} = MM_TABLES.SERVER;

const ShareHandler = <TBase extends Constructor<ServerDataOperatorBase>>(superclass: TBase) =>
    class extends superclass {
        handleShares = async ({shares, prepareRecordsOnly = true}: HandleSharesArgs): Promise<ShareModel[]> => {
            if (!shares?.length) {
                logWarning('An empty or undefined "shares" array has been passed to the handleShares method');
                return [];
            }

            const createOrUpdateRawValues = getUniqueRawsBy({raws: shares, key: 'id'}).map((r) => ({
                ...r,
                id: r.id ?? r.remote_id,
            }));

            return this.handleRecords(
                {
                    fieldName: 'id',
                    transformer: transformShareRecord,
                    createOrUpdateRawValues,
                    tableName: SHARE,
                    prepareRecordsOnly,
                },
                'handleShares',
            ) as Promise<ShareModel[]>;
        };
    };

export default ShareHandler;
