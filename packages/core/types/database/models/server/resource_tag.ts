// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import type ResourceModel from '@plaatfm/core/types/database/models/server/resource';
import type TagModel from '@plaatfm/core/types/database/models/server/tag';
import type {Relation, Model} from '@nozbe/watermelondb';
import type {Associations} from '@nozbe/watermelondb/Model';

/**
 * ResourceTag associates a tag with a resource.
 */
declare class ResourceTagModel extends Model {
    /** table (name) : ResourceTag */
    static table: string;

    /** associations : Describes every relationship to this table. */
    static associations: Associations;

    /** resource_id : Foreign key to the tagged resource */
    resourceId: string;

    /** tag : The tag value */
    tag: string;

    /** resource : Resource tagged by this record */
    resource: Relation<ResourceModel>;

    /** tagRecord : Tag record when the Tag row matches this tag */
    tagRecord: Relation<TagModel>;
}

export default ResourceTagModel;
