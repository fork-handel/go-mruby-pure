// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {OperationType} from '@plaatfm/core/constants/database';
import {transformResourceRecord} from '@plaatfm/core/database/operator/server_data_operator/transformers/resource';
import {createTestConnection} from '@plaatfm/core/database/operator/utils/create_test_connection';
import TestHelper from '@test/test_helper';

describe('*** RESOURCE Prepare Records Test ***', () => {
    it('=> transformResourceRecord: should return an array of type ResourceModel', async () => {
        expect.assertions(3);

        const database = await createTestConnection({databaseName: 'resource_prepare_records', setActive: true});
        expect(database).toBeTruthy();

        const preparedRecords = await transformResourceRecord({
            action: OperationType.CREATE,
            database: database!,
            value: {
                record: undefined,
                raw: TestHelper.fakeResource({
                    id: 'file-id-1',
                    parentReference: {driveId: 'drive-id-1', id: 'root', path: '/drive/root:'},
                }),
            },
        });

        expect(preparedRecords).toBeTruthy();
        expect(preparedRecords!.collection.table).toBe('Resource');
    });

    it('=> transformResourceRecord: derives the parent path for a WebDAV listing', async () => {
        const database = await createTestConnection({databaseName: 'resource_parent_path', setActive: true});

        const prepared = await transformResourceRecord({
            action: OperationType.CREATE,
            database: database!,
            value: {
                record: undefined,
                raw: TestHelper.fakeResource({
                    id: 'webdav-1',
                    name: 'New file.md',
                    path: '/New file.md',
                    parentReference: undefined,
                }),
            },
        });

        expect(prepared!.path).toBe('/New file.md');
        expect(prepared!.parentPath).toBe('/');
    });

    it('=> transformResourceRecord: a trashed row keeps its path but has no parent path', async () => {
        const database = await createTestConnection({databaseName: 'resource_trashed_parent_path', setActive: true});

        const prepared = await transformResourceRecord({
            action: OperationType.CREATE,
            database: database!,
            value: {
                record: undefined,
                raw: TestHelper.fakeResource({
                    id: 'trash-1',
                    name: 'probe-folder',
                    path: '/probe-folder',
                    parentReference: undefined,
                    deleted: {state: 'trashed'},
                }),
            },
        });

        expect(prepared!.deletedState).toBe('trashed');
        expect(prepared!.path).toBe('/probe-folder');
        // Watermelon text fields read cleared values back as null.
        expect(prepared!.parentPath).toBeFalsy();
    });
});
