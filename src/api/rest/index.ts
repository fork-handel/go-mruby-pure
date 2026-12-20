import mix from '@/api/mix';
import ClientBase from '@/api/base';

import ClientActivities, {type ClientActivitiesMix} from '@/api/rest/activities';
import ClientApplications, {type ClientApplicationsMix} from '@/api/rest/applications';
import ClientAuthApp, {type ClientAuthAppMix} from '@/api/rest/auth_app';
import ClientDriveItems, {type ClientDriveItemsMix} from '@/api/rest/drive_items';
import ClientDrives, {type ClientDrivesMix} from '@/api/rest/drives';
import ClientFavorites, {type ClientFavoritesMix} from '@/api/rest/favorites';
import ClientGroups, {type ClientGroupsMix} from '@/api/rest/groups';
import ClientGuestLinks, {type ClientGuestLinksMix} from '@/api/rest/guest_links';
import ClientMotionPhoto, {type ClientMotionPhotoMix} from '@/api/rest/motionPhoto';
import ClientOcs, {type ClientOcsMix} from '@/api/rest/ocs';
import ClientPathForFileId, {type ClientPathForFileIdMix} from '@/api/rest/pathForFileId';
import ClientPermissions, {type ClientPermissionsMix} from '@/api/rest/permissions';
import ClientPhotos, {type ClientPhotosMix} from '@/api/rest/photos';
import ClientScienceMesh, {type ClientScienceMeshMix} from '@/api/rest/sciencemesh';
import ClientSearch, {type ClientSearchMix} from '@/api/rest/search';
import ClientSettings, {type ClientSettingsMix} from '@/api/rest/settings';
import ClientTags, {type ClientTagsMix} from '@/api/rest/tags';
import ClientUsers, {type ClientUsersMix} from '@/api/rest/users';
import ClientVersions, {type ClientVersionsMix} from '@/api/rest/versions';
import ClientWebdav, {type ClientWebdavMix} from '@/api/rest/webdav';

import {isErrorWithStatusCode} from '@/utils/errors';

import type {APIClientInterface} from '@/client/network_client';
import type {ClientOptions} from '@/api/client_types';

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
                    this.setClientCredentials(token);
                    return super.doFetchWithTracking(url, options, returnDataOnly);
                }
            }
            throw error;
        }
    }
}

export {Client};
