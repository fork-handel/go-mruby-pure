// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import type {Model} from '@nozbe/watermelondb';

/**
 * The Info model holds app information such as the version number, build
 * number, and creation date.
 */
declare class InfoModel extends Model {
    /** table (name) : Info */
    static table: string;

    /** build_number : Build number for the app */
    buildNumber: string;

    /** created_at : Date of creation for this version */
    createdAt: number;

    /** version_number : Version number for the app */
    versionNumber: string;
}

export default InfoModel;
