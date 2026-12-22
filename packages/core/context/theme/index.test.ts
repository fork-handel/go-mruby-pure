jest.mock('uniwind', () => ({
    Uniwind: {setTheme: jest.fn()},
}));

jest.mock('@plaatfm/core/store/ephemeral_store', () => ({
    __esModule: true,
    default: {
        getTheme: jest.fn(),
        setTheme: jest.fn(),
    },
}));

import {getThemeByName, getThemeNameFromPreferences} from '@plaatfm/core/context/theme';

import type PreferenceModel from '@plaatfm/core/database/models/server/preference';

const preference = (value: string): PreferenceModel =>
    ({
        category: 'theme',
        name: 'theme',
        value,
    }) as PreferenceModel;

describe('theme context preference parsing', () => {
    it('defaults to system when there is no preference', () => {
        expect(getThemeNameFromPreferences([])).toBe('system');
    });

    it('reads the stored theme name', () => {
        expect(getThemeNameFromPreferences([preference('{"name":"dark"}')])).toBe('dark');
        expect(getThemeNameFromPreferences([preference('{"name":"light"}')])).toBe('light');
        expect(getThemeNameFromPreferences([preference('{"name":"system"}')])).toBe('system');
    });

    it('falls back to system on malformed or unknown values', () => {
        expect(getThemeNameFromPreferences([preference('not json')])).toBe('system');
        expect(getThemeNameFromPreferences([preference('{"name":"purple"}')])).toBe('system');
        expect(getThemeNameFromPreferences([preference('')])).toBe('system');
    });

    it('maps the three options to a Theme', () => {
        expect(getThemeByName('light').type).toBe('Denim');
        expect(getThemeByName('dark').type).toBe('Onyx');
    });
});
