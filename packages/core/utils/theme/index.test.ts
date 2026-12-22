import {Preferences} from '@plaatfm/core/constants';
import EphemeralStore from '@plaatfm/core/store/ephemeral_store';

import {updateThemeIfNeeded} from '@plaatfm/core/utils/theme';

const themes = Preferences.THEMES;

describe('updateThemeIfNeeded', () => {
    it('should update the theme if it is different from the stored theme', () => {
        const theme = {sidebarBg: '#000000'} as Theme;
        EphemeralStore.setTheme({sidebarBg: '#ffffff'} as Theme);
        updateThemeIfNeeded(theme);
        expect(EphemeralStore.getTheme()).toBe(theme);
    });

    it('should not update the theme if it is the same as the stored theme', () => {
        const theme = {sidebarBg: '#000000'} as Theme;
        EphemeralStore.setTheme(theme);
        updateThemeIfNeeded(theme);
        expect(EphemeralStore.getTheme()).toBe(theme);
    });
});
