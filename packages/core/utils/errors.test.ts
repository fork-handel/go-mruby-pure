// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {isErrorWithStatusCode, isErrorWithUrl, getFullErrorMessage} from '@plaatfm/core/utils/errors';
import {getIntlShape} from '@plaatfm/core/utils/general';

describe('Errors', () => {
    test('isErrorWithStatusCode', () => {
        expect(isErrorWithStatusCode('error')).toBe(false);
        expect(isErrorWithStatusCode({message: 'some error'})).toBe(false);
        expect(isErrorWithStatusCode({status_code: 95})).toBe(true);
    });

    test('isErrorWithUrl', () => {
        expect(isErrorWithUrl('error')).toBe(false);
        expect(isErrorWithUrl({message: 'some error'})).toBe(false);
        expect(isErrorWithUrl({url: 'http://localhost:8065'})).toBe(true);
    });

    test('getFullErrorMessage', () => {
        const intl = getIntlShape();
        expect(getFullErrorMessage('error', intl)).toBe('error');
        expect(getFullErrorMessage({details: 'more info', message: 'error message'}, intl)).toBe(
            'error message; more info',
        );
        expect(getFullErrorMessage({details: 'more info', message: 'error message'}, intl, 3)).toBe(
            'error message; error message',
        );
        expect(
            getFullErrorMessage(
                {
                    details: 'more info',
                    message: 'error message',
                    intl: {id: 'some_error_id', defaultMessage: 'message text'},
                },
                intl,
            ),
        ).toBe('message text; more info');
        expect(
            getFullErrorMessage({
                details: 'more info',
                message: 'error message',
                intl: {id: 'some_error_id', defaultMessage: 'default message text'},
            }),
        ).toBe('default message text; more info');

        expect(
            getFullErrorMessage({
                details: 'more info',
            }),
        ).toBe('Unknown error; more info');
    });
});
