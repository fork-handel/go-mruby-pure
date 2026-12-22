// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {Q} from '@nozbe/watermelondb';

import {MM_TABLES} from '@plaatfm/core/constants/database';

import type InfoModel from '@plaatfm/core/database/models/app/info';
import type {Database} from '@nozbe/watermelondb';

const {
    APP: {INFO},
} = MM_TABLES;

export const getLastInstalledVersion = async (database?: Database) => {
    try {
        const infos = await database?.get<InfoModel>(INFO).query(Q.sortBy('created_at', Q.desc), Q.take(1)).fetch();
        return infos?.[0];
    } catch {
        return undefined;
    }
};
