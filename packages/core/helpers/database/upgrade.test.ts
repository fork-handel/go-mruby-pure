// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {beforeUpgrade} from '@plaatfm/core/helpers/database/upgrade';
import {getLastInstalledVersion} from '@plaatfm/core/queries/app/info';

jest.mock('@plaatfm/core/queries/app/info', () => ({
    getLastInstalledVersion: jest.fn(),
}));

jest.mock('@plaatfm/core/utils/log', () => ({
    logError: jest.fn(),
    logInfo: jest.fn(),
}));

const info = (versionNumber: string, buildNumber: string) =>
    ({versionNumber, buildNumber}) as Awaited<ReturnType<typeof getLastInstalledVersion>>;

describe('beforeUpgrade', () => {
    const deleteServerDatabaseFiles = jest.fn().mockResolvedValue(undefined);
    const manager = {serverDatabases: {} as Record<string, unknown>, deleteServerDatabaseFiles};

    beforeEach(() => {
        jest.clearAllMocks();
    });

    it('removes every server database when upgrading from 2.0.0 build < 450', async () => {
        jest.mocked(getLastInstalledVersion).mockResolvedValue(info('2.0.0', '449'));

        await beforeUpgrade.call(manager, ['https://a', 'https://b'], '2.0.0', '450');

        expect(deleteServerDatabaseFiles).toHaveBeenCalledTimes(2);
        expect(deleteServerDatabaseFiles).toHaveBeenNthCalledWith(1, 'https://a');
        expect(deleteServerDatabaseFiles).toHaveBeenNthCalledWith(2, 'https://b');
    });

    it.each([
        ['no stored version', undefined, ['https://a'], '2.0.0', '450'],
        ['same version and build', info('2.0.0', '449'), ['https://a'], '2.0.0', '449'],
        ['build 450 or later', info('2.0.0', '450'), ['https://a'], '2.0.0', '451'],
        ['a different version', info('2.0.1', '100'), ['https://a'], '2.0.0', '450'],
        ['no server urls', info('2.0.0', '449'), [], '2.0.0', '450'],
    ])('does nothing for %s', async (_name, stored, serverUrls, versionNumber, buildNumber) => {
        jest.mocked(getLastInstalledVersion).mockResolvedValue(stored);

        await beforeUpgrade.call(manager, serverUrls, versionNumber, buildNumber);

        expect(deleteServerDatabaseFiles).not.toHaveBeenCalled();
    });

    it('does not throw when deleting a database fails', async () => {
        jest.mocked(getLastInstalledVersion).mockResolvedValue(info('2.0.0', '100'));
        deleteServerDatabaseFiles.mockRejectedValueOnce(new Error('disk on fire'));

        await expect(beforeUpgrade.call(manager, ['https://a'], '2.0.0', '450')).resolves.toBeUndefined();
    });
});
