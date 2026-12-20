import Model, {type Associations} from '@nozbe/watermelondb/Model';
import {json} from '@nozbe/watermelondb/decorators';

import {MM_TABLES} from '@/constants/database';
import {safeParseJSON} from '@/utils/helpers';

import type SystemModelInterface from '@/types/database/models/server/system';

const {SYSTEM} = MM_TABLES.SERVER;

export default class SystemModel extends Model implements SystemModelInterface {
    static table = SYSTEM;

    static associations: Associations = {};

    @json('value', safeParseJSON) value!: any;
}
