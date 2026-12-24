import {Q} from '@nozbe/watermelondb';
import type {Database, Model, Query} from '@nozbe/watermelondb';
import {of as of$} from 'rxjs';
import {switchMap} from 'rxjs/operators';

import {MM_TABLES} from '@/constants/database';
import type VikunjaLabelModel from '@/database/models/label';
import {queryTaskLabelsForLabel} from '@/queries/servers/task';

const {LABEL} = MM_TABLES.SERVER;

/** Read side for Vikunja labels. */

export const getLabelById = async (database: Database, labelId: string): Promise<VikunjaLabelModel | undefined> => {
    try {
        return await database.get<VikunjaLabelModel>(LABEL).find(labelId);
    } catch {
        return undefined;
    }
};

export const observeLabel = (database: Database, labelId: string) =>
    database
        .get<VikunjaLabelModel>(LABEL)
        .query(Q.where('id', labelId), Q.take(1))
        .observe()
        .pipe(switchMap((result) => (result.length ? result[0].observe() : of$(undefined))));

export const queryAllLabels = (database: Database): Query<VikunjaLabelModel> =>
    database.get<VikunjaLabelModel>(LABEL).query(Q.sortBy('title', Q.asc));

export const observeLabels = (database: Database) =>
    queryAllLabels(database).observeWithColumns(['title', 'hex_color', 'description']);

export {queryTaskLabelsForLabel};

export const prepareDeleteLabel = async (label: VikunjaLabelModel): Promise<Model[]> => {
    try {
        const prepared: Model[] = [label.prepareDestroyPermanently()];
        const joins = await queryTaskLabelsForLabel(label.database, label.id)
            .fetch()
            .catch(() => []);
        prepared.push(...joins.map((r) => r.prepareDestroyPermanently()));
        return prepared;
    } catch {
        return [];
    }
};
