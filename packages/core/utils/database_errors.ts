// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {getFullErrorMessage} from '@plaatfm/core/utils/errors';

const DATABASE_CORRUPTION_MESSAGES = [
    'database disk image is malformed',

    // LokiJS's IndexedDB adapter, which stores the databases on web.
    'Corrupted database',
];

export function isDatabaseCorruptionError(error: unknown): boolean {
    const message = getFullErrorMessage(error);
    return DATABASE_CORRUPTION_MESSAGES.some((m) => message.includes(m));
}
