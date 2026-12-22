import Model, {type Associations} from '@nozbe/watermelondb/Model';
import type {Query} from '@nozbe/watermelondb';
import {children, field, text} from '@nozbe/watermelondb/decorators';

import {MM_TABLES} from '@plaatfm/core/constants/database';

import type ResourceTagModel from '@plaatfm/core/types/database/models/server/resource_tag';
import type TagModelInterface from '@plaatfm/core/types/database/models/server/tag';

const {RESOURCE_TAG, TAG} = MM_TABLES.SERVER;

export default class TagModel extends Model implements TagModelInterface {
    static table = TAG;

    static associations: Associations = {
        [RESOURCE_TAG]: {type: 'has_many', foreignKey: 'tag'},
    };

    @text('tag') tag!: string;
    @text('raw_json') rawJson!: string | undefined;
    @field('last_fetched_at') lastFetchedAt!: number | undefined;

    /** resourceTags : Resources associated with this tag */
    @children(RESOURCE_TAG) resourceTags!: Query<ResourceTagModel>;
}
