// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import type DriveModel from '@plaatfm/core/types/database/models/server/drive';
import type ResourceModel from '@plaatfm/core/types/database/models/server/resource';
import type {Relation, Model} from '@nozbe/watermelondb';
import type {Associations} from '@nozbe/watermelondb/Model';

/**
 * The Share model stores a permission grant on a resource or drive.
 */
declare class ShareModel extends Model {
    /** table (name) : Share */
    static table: string;

    /** associations : Describes every relationship to this table. */
    static associations: Associations;

    /** remote_id : The share's remote id */
    remoteId: string;

    /** resource_id : The foreign key to the shared resource */
    resourceId: string;

    /** drive_id : The foreign key to the containing drive */
    driveId: string | undefined;

    /** roles : The share roles */
    roles: string[] | undefined;

    /** granted_to_v2 : The grantee details */
    grantedToV2: Record<string, unknown> | undefined;

    /** granted_to_identities : The granted identities */
    grantedToIdentities: Record<string, unknown>[] | undefined;

    /** link : The public link details */
    link: Record<string, unknown> | undefined;

    /** invitation : The invitation details */
    invitation: Record<string, unknown> | undefined;

    /** expiration_date_time : When the share expires */
    expirationDateTime: number | undefined;

    /** created_date_time : When the share was created */
    createdDateTime: number | undefined;

    /** has_password : Whether the link is password protected */
    hasPassword: boolean | undefined;

    /** libre_graph_permissions_actions : The allowed permission actions */
    libreGraphPermissionsActions: string[] | undefined;

    /** raw_json : The original API payload */
    rawJson: string;

    /** last_fetched_at : When the row was last fetched */
    lastFetchedAt: number;

    /** resource : Resource this share applies to */
    resource: Relation<ResourceModel>;

    /** drive : Drive this share is associated with */
    drive: Relation<DriveModel>;
}

export default ShareModel;
