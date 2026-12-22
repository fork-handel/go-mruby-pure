// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import NetworkManager from '@plaatfm/core/managers/network_manager';
import {getFullErrorMessage} from '@plaatfm/core/utils/errors';
import {logDebug} from '@plaatfm/core/utils/log';

export const fetchSessionAttributesManifest = async (
    serverUrl: string,
): Promise<{manifest?: SAField[]; error?: unknown}> => {
    try {
        const client = NetworkManager.getClient(serverUrl);
        const manifest = await (
            client as unknown as {getSessionAttributesManifest: () => Promise<SAField[]>}
        ).getSessionAttributesManifest();
        return {manifest};
    } catch (error) {
        logDebug('error on fetchSessionAttributesManifest', getFullErrorMessage(error));
        return {error};
    }
};
