import Model from '@nozbe/watermelondb/Model';
import {field, json} from '@nozbe/watermelondb/decorators';

import {MM_TABLES} from '@plaatfm/core/constants/database';
import {safeParseJSON} from '@plaatfm/core/utils/helpers';

import type RoleModelInterface from '@plaatfm/core/types/database/models/server/role';

const {ROLE} = MM_TABLES.SERVER;

/** The Role model will describe the set of permissions for each role */
export default class RoleModel extends Model implements RoleModelInterface {
    /** table (name) : Role */
    static table = ROLE;

    /** name  : The role's name */
    @field('name') name!: string;

    /** permissions : The different permissions associated to that role */
    @json('permissions', safeParseJSON) permissions!: string[];
}
