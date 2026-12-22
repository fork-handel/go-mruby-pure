// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import type {Model} from '@nozbe/watermelondb';
import type {Associations} from '@nozbe/watermelondb/Model';

/**
 * The System model is a key-value pair store for server configuration and
 * client state.
 */
declare class SystemModel extends Model {
    /** table (name) : System */
    static table: string;

    /** associations : Describes every relationship to this table. */
    static associations: Associations;

    /** value : The value whose key is the id column */
    value: any;
}

export default SystemModel;
