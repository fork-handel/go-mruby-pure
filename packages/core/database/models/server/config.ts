import Model, {type Associations} from '@nozbe/watermelondb/Model';
import {field} from '@nozbe/watermelondb/decorators';

import {MM_TABLES} from '@plaatfm/core/constants/database';

import type ConfigModelInterface from '@plaatfm/core/types/database/models/server/config';

const {CONFIG} = MM_TABLES.SERVER;

export default class ConfigModel extends Model implements ConfigModelInterface {
    static table = CONFIG;

    static associations: Associations = {};

    @field('value') value!: string;
}
