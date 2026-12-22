import Model, {type Associations} from '@nozbe/watermelondb/Model';
import {field, json, text} from '@nozbe/watermelondb/decorators';

import {MM_TABLES} from '@plaatfm/core/constants/database';
import {safeParseJSON} from '@plaatfm/core/utils/helpers';

import type ActivityModelInterface from '@plaatfm/core/types/database/models/server/activity';

const {ACTIVITY} = MM_TABLES.SERVER;

export default class ActivityModel extends Model implements ActivityModelInterface {
    static table = ACTIVITY;

    static associations: Associations = {};

    @text('activity_id') activityId!: string;
    @json('times', safeParseJSON) times!: Record<string, unknown> | undefined;
    @json('template', safeParseJSON) template!: Record<string, unknown> | undefined;
    @text('raw_json') rawJson!: string;
    @field('last_fetched_at') lastFetchedAt!: number;
}
