import {Model} from '@nozbe/watermelondb';
import {field, text} from '@nozbe/watermelondb/decorators';

import {MM_TABLES} from '@plaatfm/core/constants/database';

import type InfoModelInterface from '@plaatfm/core/types/database/models/app/info';

const {INFO} = MM_TABLES.APP;

export default class InfoModel extends Model implements InfoModelInterface {
    static table = INFO;

    @text('build_number') buildNumber!: string;
    @field('created_at') createdAt!: number;
    @text('version_number') versionNumber!: string;
}
