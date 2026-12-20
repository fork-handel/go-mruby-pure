import LokiJSAdapter from '@nozbe/watermelondb/adapters/lokijs';

import {createAdapter} from '@/database/manager/adapter.web';
import {schema} from '@/database/schema/app';
import {getMessages} from '@/store/messages_store';
import {isDatabaseCorruptionError} from '@/utils/database_errors';
import {getFirstCall} from '@test/mock_helpers';

jest.mock('@nozbe/watermelondb/adapters/lokijs', () => ({__esModule: true, default: jest.fn()}));

describe('web database adapter', () => {
    beforeEach(() => jest.mocked(LokiJSAdapter).mockClear());

    it('tells the user when the browser is out of storage space', () => {
        createAdapter({dbName: 'app', schema});
        getFirstCall(jest.mocked(LokiJSAdapter))[0].onQuotaExceededError?.(new Error('QuotaExceededError'));

        expect(getMessages()).toEqual([expect.objectContaining({status: 'danger', timeout: 0})]);
    });

    it('reports a failed setup to migrationEvents.onError', () => {
        const onError = jest.fn();
        createAdapter({dbName: 'app', schema, migrationEvents: {onStart: jest.fn(), onSuccess: jest.fn(), onError}});

        const error = new Error('Corrupted database - missing database metadata');
        getFirstCall(jest.mocked(LokiJSAdapter))[0].onSetUpError?.(error);

        expect(onError).toHaveBeenCalledWith(error);
        expect(isDatabaseCorruptionError(error)).toBe(true);
    });
});
