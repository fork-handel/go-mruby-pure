import Model, {type Associations} from '@nozbe/watermelondb/Model';
import {field, json, text} from '@nozbe/watermelondb/decorators';

import {MM_TABLES} from '@plaatfm/core/constants/database';
import {safeParseJSON} from '@plaatfm/core/utils/helpers';

import type ApplicationModelInterface from '@plaatfm/core/types/database/models/server/application';

const {APPLICATION} = MM_TABLES.SERVER;

export default class ApplicationModel extends Model implements ApplicationModelInterface {
    static table = APPLICATION;

    static associations: Associations = {};

    @text('application_id') applicationId!: string;
    @text('display_name') displayName!: string | undefined;
    @json('app_roles', safeParseJSON) appRoles!: Record<string, unknown>[] | undefined;
    @text('raw_json') rawJson!: string;
    @field('last_fetched_at') lastFetchedAt!: number;
}
