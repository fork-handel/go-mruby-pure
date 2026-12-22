// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import type InfoModel from '@plaatfm/core/database/models/app/info';
import type {AppInfo} from '@plaatfm/core/database/operator/app_data_operator/types';

export const buildAppInfoKey = (info: InfoModel | AppInfo) => {
    if ('build_number' in info) {
        return `${info.version_number}-${info.build_number}`;
    }

    return `${info.versionNumber}-${info.buildNumber}`;
};
