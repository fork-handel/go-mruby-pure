// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {MM_TABLES} from '@/constants/database';
import {transformApplicationRecord} from '@/database/operator/server_data_operator/transformers/application';
import {getUniqueRawsBy} from '@/database/operator/utils/general';
import {logWarning} from '@/utils/log';

import type ServerDataOperatorBase from '@/database/operator/server_data_operator/handlers';
import type {Constructor} from '@/database/operator/server_data_operator/types';
import type ApplicationModel from '@/database/models/server/application';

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
