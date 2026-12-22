import Model, {type Associations} from '@nozbe/watermelondb/Model';
import {field, immutableRelation} from '@nozbe/watermelondb/decorators';

import {MM_TABLES} from '@plaatfm/core/constants/database';

import type {Relation} from '@nozbe/watermelondb';
import type PreferenceModelInterface from '@plaatfm/core/types/database/models/server/preference';
import type UserModel from '@plaatfm/core/types/database/models/server/user';

const {PREFERENCE, USER} = MM_TABLES.SERVER;

/**
 * Port of refs/mattermost-mobile/app/database/models/server/preference.ts.
 * Holds the user's preferences (the theme, today) in the server database so
 * the theme provider can observe them instead of owning a second store.
 */
export default class PreferenceModel extends Model implements PreferenceModelInterface {
    static table = PREFERENCE;

    static associations: Associations = {
        [USER]: {type: 'belongs_to', key: 'user_id'},
    };

    @field('category') category!: string;
    @field('name') name!: string;
    @field('user_id') userId!: string;
    @field('value') value!: string;

    @immutableRelation(USER, 'user_id') user!: Relation<UserModel>;
}
