// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {cleanUrlForLogging} from '@plaatfm/core/utils/url';

describe('cleanUrlForLogging', () => {
    const baseUrl = 'https://example.com';

    test('should clean the URL for logging', () => {
        const apiUrl = 'https://example.com/api/v4/users/me';
        const result = cleanUrlForLogging(baseUrl, apiUrl);
        expect(result).toBe('/api/v4/users/me');
    });

    test('should filter the query string from the URL', () => {
        const apiUrl = 'https://example.com/api/v4/users/me?token=123';
        const result = cleanUrlForLogging(baseUrl, apiUrl);
        expect(result).toBe('/api/v4/users/me?<filtered>');
    });

    test('should filter out unrecognized parts of the URL', () => {
        const apiUrl = 'https://example.com/api/v4/users/me/unknown';
        const result = cleanUrlForLogging(baseUrl, apiUrl);
        expect(result).toBe('/api/v4/users/me/<filtered>');
    });

    test('should keep OpenCloud routes but filter ids and file names', () => {
        expect(cleanUrlForLogging(baseUrl, 'https://example.com/graph/v1beta1/drives/d1/items/i1/permissions')).toBe(
            '/graph/v1beta1/drives/<filtered>/items/<filtered>/permissions',
        );
        expect(cleanUrlForLogging(baseUrl, 'https://example.com/dav/spaces/d1/Private/salary.pdf')).toBe(
            '/dav/spaces/<filtered>/<filtered>/<filtered>',
        );
    });

    test('should filter folders that share their name with a route', () => {
        expect(cleanUrlForLogging(baseUrl, 'https://example.com/remote.php/dav/spaces/d1/private//password/test')).toBe(
            '/remote.php/dav/spaces/<filtered>/<filtered>//<filtered>/<filtered>',
        );
        expect(cleanUrlForLogging(baseUrl, 'https://example.com/dav/public-files/token/files')).toBe(
            '/dav/public-files/<filtered>/<filtered>',
        );
    });
});
