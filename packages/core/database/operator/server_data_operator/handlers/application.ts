// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {MM_TABLES} from '@plaatfm/core/constants/database';
import {transformApplicationRecord} from '@plaatfm/core/database/operator/server_data_operator/transformers/application';
import {getUniqueRawsBy} from '@plaatfm/core/database/operator/utils/general';
import {logWarning} from '@plaatfm/core/utils/log';

import type ServerDataOperatorBase from '@plaatfm/core/database/operator/server_data_operator/handlers';
import type {Constructor} from '@plaatfm/core/database/operator/server_data_operator/types';
import type ApplicationModel from '@plaatfm/core/database/models/server/application';

export interface ApplicationHandlerMix {
    handleApplications: ({applications, prepareRecordsOnly}: HandleApplicationsArgs) => Promise<ApplicationModel[]>;
}

export type HandleApplicationsArgs = {
    applications?: Record<string, any>[];
    prepareRecordsOnly?: boolean;
};

const {APPLICATION} = MM_TABLES.SERVER;

const ApplicationHandler = <TBase extends Constructor<ServerDataOperatorBase>>(superclass: TBase) =>
    class extends superclass {
        handleApplications = async ({
            applications,
            prepareRecordsOnly = true,
        }: HandleApplicationsArgs): Promise<ApplicationModel[]> => {
            if (!applications?.length) {
                logWarning(
                    'An empty or undefined "applications" array has been passed to the handleApplications method',
                );
                return [];
            }

            const createOrUpdateRawValues = getUniqueRawsBy({raws: applications, key: 'id'}).map((r) => ({
                ...r,
                id: r.id ?? r.application_id,
            }));

            return this.handleRecords(
                {
                    fieldName: 'id',
                    transformer: transformApplicationRecord,
                    createOrUpdateRawValues,
                    tableName: APPLICATION,
                    prepareRecordsOnly,
                },
                'handleApplications',
            ) as Promise<ApplicationModel[]>;
        };
    };

export default ApplicationHandler;
