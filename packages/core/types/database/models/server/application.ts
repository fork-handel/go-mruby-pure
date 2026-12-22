// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import type {Model} from '@nozbe/watermelondb';
import type {Associations} from '@nozbe/watermelondb/Model';

/**
 * The Application model stores a registered OpenCloud application.
 */
declare class ApplicationModel extends Model {
    /** table (name) : Application */
    static table: string;

    /** associations : Describes every relationship to this table. */
    static associations: Associations;

    /** application_id : The application's remote id */
    applicationId: string;

    /** display_name : The application display name */
    displayName: string | undefined;

    /** app_roles : The application app roles */
    appRoles: Record<string, unknown>[] | undefined;

    /** raw_json : The original API payload */
    rawJson: string;

    /** last_fetched_at : When the row was last fetched */
    lastFetchedAt: number;
}

export default ApplicationModel;
