// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import type ResourceTagModel from '@plaatfm/core/types/database/models/server/resource_tag';
import type {Query, Model} from '@nozbe/watermelondb';
import type {Associations} from '@nozbe/watermelondb/Model';

/**
 * The Tag model stores a tag known to the server.
 */
declare class TagModel extends Model {
    /** table (name) : Tag */
    static table: string;

    /** associations : Describes every relationship to this table. */
    static associations: Associations;

    /** tag : The tag value */
    tag: string;

    /** raw_json : The original API payload */
    rawJson: string | undefined;

    /** last_fetched_at : When the row was last fetched */
    lastFetchedAt: number | undefined;

    /** resourceTags : Resources associated with this tag */
    resourceTags: Query<ResourceTagModel>;
}

export default TagModel;
