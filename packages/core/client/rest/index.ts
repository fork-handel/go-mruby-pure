import mix from '@plaatfm/core/client/mix';
import ClientBase from '@plaatfm/core/client/base';

import ClientActivities, {type ClientActivitiesMix} from '@plaatfm/core/client/rest/activities';
import ClientApplications, {type ClientApplicationsMix} from '@plaatfm/core/client/rest/applications';
import ClientAuthApp, {type ClientAuthAppMix} from '@plaatfm/core/client/rest/auth_app';
import ClientDriveItems, {type ClientDriveItemsMix} from '@plaatfm/core/client/rest/drive_items';
import ClientDrives, {type ClientDrivesMix} from '@plaatfm/core/client/rest/drives';
import ClientFavorites, {type ClientFavoritesMix} from '@plaatfm/core/client/rest/favorites';
import ClientGroups, {type ClientGroupsMix} from '@plaatfm/core/client/rest/groups';
import ClientGuestLinks, {type ClientGuestLinksMix} from '@plaatfm/core/client/rest/guest_links';
import ClientMotionPhoto, {type ClientMotionPhotoMix} from '@plaatfm/core/client/rest/motionPhoto';
import ClientOcs, {type ClientOcsMix} from '@plaatfm/core/client/rest/ocs';
import ClientPathForFileId, {type ClientPathForFileIdMix} from '@plaatfm/core/client/rest/pathForFileId';
import ClientPermissions, {type ClientPermissionsMix} from '@plaatfm/core/client/rest/permissions';
import ClientPhotos, {type ClientPhotosMix} from '@plaatfm/core/client/rest/photos';
import ClientScienceMesh, {type ClientScienceMeshMix} from '@plaatfm/core/client/rest/sciencemesh';
import ClientSearch, {type ClientSearchMix} from '@plaatfm/core/client/rest/search';
import ClientSettings, {type ClientSettingsMix} from '@plaatfm/core/client/rest/settings';
import ClientTags, {type ClientTagsMix} from '@plaatfm/core/client/rest/tags';
import ClientUsers, {type ClientUsersMix} from '@plaatfm/core/client/rest/users';
import ClientVersions, {type ClientVersionsMix} from '@plaatfm/core/client/rest/versions';
import ClientWebdav, {type ClientWebdavMix} from '@plaatfm/core/client/rest/webdav';

import {isErrorWithStatusCode} from '@plaatfm/core/utils/errors';
import {logDebug} from '@plaatfm/core/utils/log';

import type {APIClientInterface} from '@plaatfm/core/client/network_client';
import type {ClientOptions} from '@plaatfm/core/client/client_types';

interface Client
    extends ClientBase,
        ClientActivitiesMix,
        ClientApplicationsMix,
        ClientAuthAppMix,
        ClientDriveItemsMix,
        ClientDrivesMix,
        ClientFavoritesMix,
        ClientGroupsMix,
        ClientGuestLinksMix,
        ClientMotionPhotoMix,
        ClientOcsMix,
        ClientPathForFileIdMix,
        ClientPermissionsMix,
        ClientPhotosMix,
        ClientScienceMeshMix,
        ClientSearchMix,
        ClientSettingsMix,
        ClientTagsMix,
        ClientUsersMix,
        ClientVersionsMix,
        ClientWebdavMix {}

class Client extends mix(ClientBase).with(
    ClientActivities,
    ClientApplications,
    ClientAuthApp,
    ClientDriveItems,
    ClientDrives,
    ClientFavorites,
    ClientGroups,
    ClientGuestLinks,
    ClientMotionPhoto,
    ClientOcs,
    ClientPathForFileId,
    ClientPermissions,
    ClientPhotos,
    ClientScienceMesh,
    ClientSearch,
    ClientSettings,
    ClientTags,
    ClientUsers,
    ClientVersions,
    ClientWebdav,
) {
    constructor(apiClient: APIClientInterface, serverUrl?: string, bearerToken?: string, csrfToken?: string) {
        super(apiClient, serverUrl, bearerToken, csrfToken);
    }

    // The token refresher/failure handler live on ClientBase (shared with
    // the DAV transport's refresh-retry there). Refresh once and retry the same
    // request; a rejected refresh ends the session (a retry failing for
    // another reason — 403/500/network — propagates its own error instead).
    // This is the only OIDC extension over mattermost's transport.
    async doFetchWithTracking(url: string, options: ClientOptions, returnDataOnly = true) {
        try {
            return await super.doFetchWithTracking(url, options, returnDataOnly);
        } catch (error) {
            if (this.tokenRefresher && isErrorWithStatusCode(error) && error.status_code === 401) {
                let token: string;
                try {
                    token = await this.tokenRefresher();
                } catch (refreshError) {
                    this.authFailureHandler?.(refreshError);
                    throw error;
                }
                if (token) {
                    logDebug('Client: retrying request after token refresh', this.getBaseUrl());
                    this.setClientCredentials(token);
                    logDebug('Client: native retry starting', this.getBaseUrl());
                    const response = await super.doFetchWithTracking(url, options, returnDataOnly);
                    logDebug('Client: retry completed after token refresh', this.getBaseUrl());
                    return response;
                }
            }
            throw error;
        }
    }
}

export {Client};
