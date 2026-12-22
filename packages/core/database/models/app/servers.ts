import {Model} from '@nozbe/watermelondb';
import {field, text} from '@nozbe/watermelondb/decorators';

import {MM_TABLES} from '@plaatfm/core/constants/database';

import type {default as ServersModelInterface, PersistenceFlag} from '@plaatfm/core/types/database/models/app/servers';

export type {PersistenceFlag};

const {SERVERS} = MM_TABLES.APP;

export default class ServersModel extends Model implements ServersModelInterface {
    static table = SERVERS;

    @text('db_path') dbPath!: string;
    @text('display_name') displayName!: string;
    @text('url') url!: string;
    @field('last_active_at') lastActiveAt!: number;
    @text('identifier') identifier!: string;
    @text('persistence_flag') persistenceFlag!: PersistenceFlag;
}
