import Model, {type Associations} from '@nozbe/watermelondb/Model';
import type {Relation} from '@nozbe/watermelondb';
import {field, immutableRelation, json, text} from '@nozbe/watermelondb/decorators';

import {MM_TABLES} from '@plaatfm/core/constants/database';
import {safeParseJSON} from '@plaatfm/core/utils/helpers';

import type DriveModel from '@plaatfm/core/types/database/models/server/drive';
import type ResourceModel from '@plaatfm/core/types/database/models/server/resource';
import type ShareModelInterface from '@plaatfm/core/types/database/models/server/share';

const {DRIVE, RESOURCE, SHARE} = MM_TABLES.SERVER;

export default class ShareModel extends Model implements ShareModelInterface {
    static table = SHARE;

    static associations: Associations = {
        [RESOURCE]: {type: 'belongs_to', key: 'resource_id'},
        [DRIVE]: {type: 'belongs_to', key: 'drive_id'},
    };

    @text('remote_id') remoteId!: string;
    @text('resource_id') resourceId!: string;
    @text('drive_id') driveId!: string | undefined;
    @json('roles', safeParseJSON) roles!: string[] | undefined;
    @json('granted_to_v2', safeParseJSON) grantedToV2!: Record<string, unknown> | undefined;
    @json('granted_to_identities', safeParseJSON) grantedToIdentities!: Record<string, unknown>[] | undefined;
    @json('link', safeParseJSON) link!: Record<string, unknown> | undefined;
    @json('invitation', safeParseJSON) invitation!: Record<string, unknown> | undefined;
    @field('expiration_date_time') expirationDateTime!: number | undefined;
    @field('created_date_time') createdDateTime!: number | undefined;
    @field('has_password') hasPassword!: boolean | undefined;
    @json('libre_graph_permissions_actions', safeParseJSON) libreGraphPermissionsActions!: string[] | undefined;
    @text('raw_json') rawJson!: string;
    @field('last_fetched_at') lastFetchedAt!: number;

    /** resource : Resource this share applies to */
    @immutableRelation(RESOURCE, 'resource_id') resource!: Relation<ResourceModel>;

    /** drive : Drive this share is associated with */
    @immutableRelation(DRIVE, 'drive_id') drive!: Relation<DriveModel>;
}
