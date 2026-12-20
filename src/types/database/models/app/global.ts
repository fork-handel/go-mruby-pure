// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import type {Model} from '@nozbe/watermelondb';

/**
 * The Global model is a dictionary of name-value pairs whose key is the id
 * column and whose value applies to the whole app.
 */
declare class GlobalModel extends Model {
    /** table (name) : Global */
    static table: string;

    /** value : The value part of the key-value combination */
    value: any;
}

export default GlobalModel;
