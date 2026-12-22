import Model, {type Associations} from '@nozbe/watermelondb/Model';
import {json} from '@nozbe/watermelondb/decorators';

import {MM_TABLES} from '@plaatfm/core/constants/database';
import {safeParseJSON} from '@plaatfm/core/utils/helpers';

import type SystemModelInterface from '@plaatfm/core/types/database/models/server/system';

const {SYSTEM} = MM_TABLES.SERVER;

export default class SystemModel extends Model implements SystemModelInterface {
    static table = SYSTEM;

    static associations: Associations = {};

    @json('value', safeParseJSON) value!: any;
}
