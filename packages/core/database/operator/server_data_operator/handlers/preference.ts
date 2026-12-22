import {MM_TABLES} from '@plaatfm/core/constants/database';
import {buildPreferenceKey} from '@plaatfm/core/database/operator/server_data_operator/comparators';
import {transformPreferenceRecord} from '@plaatfm/core/database/operator/server_data_operator/transformers/preference';
import {logWarning} from '@plaatfm/core/utils/log';

import type ServerDataOperatorBase from '@plaatfm/core/database/operator/server_data_operator/handlers';
import type {Constructor} from '@plaatfm/core/database/operator/server_data_operator/types';
import type PreferenceModel from '@plaatfm/core/database/models/server/preference';

export interface PreferenceHandlerMix {
    handlePreferences: ({preferences, prepareRecordsOnly, sync}: HandlePreferencesArgs) => Promise<PreferenceModel[]>;
}

export type HandlePreferencesArgs = {
    preferences?: PreferenceType[];
    prepareRecordsOnly?: boolean;
    sync?: boolean;
};

const {PREFERENCE} = MM_TABLES.SERVER;

/**
 * Port of mattermost-mobile's handlePreferences
 * (refs/mattermost-mobile/app/database/operator/server_data_operator/handlers/user.ts).
 * One row per category-name pair; with `sync` the stored rows that are no
 * longer in the incoming set are destroyed.
 */
const PreferenceHandler = <TBase extends Constructor<ServerDataOperatorBase>>(superclass: TBase) =>
    class extends superclass {
        handlePreferences = async ({
            preferences,
            prepareRecordsOnly = true,
            sync = false,
        }: HandlePreferencesArgs): Promise<PreferenceModel[]> => {
            const records: PreferenceModel[] = [];

            if (!preferences?.length) {
                logWarning('An empty or undefined "preferences" array has been passed to the handlePreferences method');
                return records;
            }

            const deleteValues: PreferenceModel[] = [];
            const stored = await this.database.get<PreferenceModel>(PREFERENCE).query().fetch();
            const storedPreferencesMap = new Map(stored.map((p) => [`${p.category}-${p.name}`, p]));

            if (sync) {
                const rawPreferencesMap = new Map(preferences.map((p) => [`${p.category}-${p.name}`, p]));
                for (const pref of stored) {
                    if (!rawPreferencesMap.get(`${pref.category}-${pref.name}`)) {
                        pref.prepareDestroyPermanently();
                        deleteValues.push(pref);
                    }
                }
            }

            const createOrUpdateRawValues = preferences.reduce((res: PreferenceType[], p) => {
                const id = `${p.category}-${p.name}`;
                const exist = storedPreferencesMap.get(id);
                if (!exist) {
                    res.push(p);
                    return res;
                }

                if (p.category !== exist.category || p.name !== exist.name || p.value !== exist.value) {
                    res.push(p);
                }

                return res;
            }, []);

            if (!createOrUpdateRawValues.length && !deleteValues.length) {
                return records;
            }

            if (createOrUpdateRawValues.length) {
                const createOrUpdate = await this.handleRecords<PreferenceModel, PreferenceType>(
                    {
                        // Mattermost keys by `user_id` because its preference ids come
                        // from the server. This app stores preferences locally, so the
                        // category-name key is the identity and a row may be written
                        // before the current user is known.
                        fieldName: 'category',
                        buildKeyRecordBy: (obj: Record<string, any>) => buildPreferenceKey(obj as PreferenceType),
                        transformer: transformPreferenceRecord,
                        prepareRecordsOnly: true,
                        createOrUpdateRawValues,
                        tableName: PREFERENCE,
                    },
                    'handlePreferences(NEVER)',
                );
                records.push(...(createOrUpdate as PreferenceModel[]));
            }

            records.push(...deleteValues);

            if (records.length && !prepareRecordsOnly) {
                await this.batchRecords(records, 'handlePreferences');
            }

            return records;
        };
    };

export default PreferenceHandler;
