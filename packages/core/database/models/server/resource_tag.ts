import Model, {type Associations} from '@nozbe/watermelondb/Model';
import type {Relation} from '@nozbe/watermelondb';
import {immutableRelation, text} from '@nozbe/watermelondb/decorators';

import {MM_TABLES} from '@plaatfm/core/constants/database';

import type ResourceModel from '@plaatfm/core/types/database/models/server/resource';
import type ResourceTagModelInterface from '@plaatfm/core/types/database/models/server/resource_tag';
import type TagModel from '@plaatfm/core/types/database/models/server/tag';

const {RESOURCE, RESOURCE_TAG, TAG} = MM_TABLES.SERVER;

export default class ResourceTagModel extends Model implements ResourceTagModelInterface {
    static table = RESOURCE_TAG;

    static associations: Associations = {
        [RESOURCE]: {type: 'belongs_to', key: 'resource_id'},
        [TAG]: {type: 'belongs_to', key: 'tag'},
    };

    @text('resource_id') resourceId!: string;
    @text('tag') tag!: string;

    /** resource : Resource tagged by this record */
    @immutableRelation(RESOURCE, 'resource_id') resource!: Relation<ResourceModel>;

    /** tagRecord : Tag record (when Tag local id matches tag value) */
    @immutableRelation(TAG, 'tag') tagRecord!: Relation<TagModel>;
}
