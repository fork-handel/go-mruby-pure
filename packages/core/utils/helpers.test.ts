// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {Platform} from 'react-native';

import {safeParseJSON, isMainActivity} from '@plaatfm/core/utils/helpers';

describe('Helpers', () => {
    afterAll(() => {
        Platform.OS = 'ios';
    });

    describe('safeParseJSON', () => {
        test('should parse valid JSON string', () => {
            const jsonString = '{"key": "value"}';
            expect(safeParseJSON(jsonString)).toEqual({key: 'value'});
        });

        test('should handle invalid JSON', () => {
            expect(safeParseJSON('invalid-json')).toBe('invalid-json');
        });

        test('should handle non-string input', () => {
            expect(safeParseJSON({key: 'value'})).toEqual({key: 'value'});
        });
    });

    describe('isMainActivity', () => {
        test('should return true on iOS', () => {
            Platform.OS = 'ios';
            const result = isMainActivity();
            expect(result).toBe(true);
        });

        test('should return true if current activity is MainActivity on Android', () => {
            Platform.OS = 'android';
            const result = isMainActivity();
            expect(result).toBe(true);
        });
    });
});
