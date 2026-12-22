import {Model} from '@nozbe/watermelondb';
import {json} from '@nozbe/watermelondb/decorators';

import {MM_TABLES} from '@plaatfm/core/constants/database';
import {safeParseJSON} from '@plaatfm/core/utils/helpers';

import type GlobalModelInterface from '@plaatfm/core/types/database/models/app/global';

const {GLOBAL} = MM_TABLES.APP;

export default class GlobalModel extends Model implements GlobalModelInterface {
    static table = GLOBAL;

    @json('value', safeParseJSON) value!: any;
}
