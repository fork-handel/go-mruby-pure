// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import type UserModel from '@plaatfm/core/types/database/models/server/user';
import type {Relation, Model} from '@nozbe/watermelondb';
import type {Associations} from '@nozbe/watermelondb/Model';

/**
 * The Preference model holds information about the user's preferences in the
 * app, such as the selected theme.
 */
declare class PreferenceModel extends Model {
    /** table (name) : Preference */
    static table: string;

    /** associations : Describes every relationship to this table. */
    static associations: Associations;

    /** category : The preference category */
    category: string;

    /** name : The preference name */
    name: string;

    /** user_id : The foreign key of the user's record */
    userId: string;

    /** value : The preference's value */
    value: string;

    /** user : The related user */
    user: Relation<UserModel>;
}

export default PreferenceModel;
