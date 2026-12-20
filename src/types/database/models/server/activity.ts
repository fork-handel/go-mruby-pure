// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import type {Model} from '@nozbe/watermelondb';
import type {Associations} from '@nozbe/watermelondb/Model';

/**
 * The Activity model stores a libregraph Activity record.
 */
declare class ActivityModel extends Model {
    /** table (name) : Activity */
    static table: string;

    /** associations : Describes every relationship to this table. */
    static associations: Associations;

    /** activity_id : The activity's remote id */
    activityId: string;

    /** times : The activity's times record */
    times: Record<string, unknown> | undefined;

    /** template : The activity's template record */
    template: Record<string, unknown> | undefined;

    /** raw_json : The original API payload */
    rawJson: string;

    /** last_fetched_at : When the row was last fetched */
    lastFetchedAt: number;
}

export default ActivityModel;
