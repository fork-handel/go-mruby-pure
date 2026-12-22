// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import type {Model} from '@nozbe/watermelondb';
import type {Associations} from '@nozbe/watermelondb/Model';

/**
 * The Config model is a key-value pair store for the server configuration.
 */
declare class ConfigModel extends Model {
    /** table (name) : Config */
    static table: string;

    /** associations : Describes every relationship to this table. */
    static associations: Associations;

    /** value : The configuration value whose key is the id column */
    value: string;
}

export default ConfigModel;
