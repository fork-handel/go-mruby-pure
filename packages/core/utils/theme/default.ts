import {Appearance} from 'react-native';

import {Preferences} from '@plaatfm/core/constants';

/** The theme used when the person has not picked one. Imports no store or context, so both can use it. */
export function getDefaultThemeByAppearance(): Theme {
    if (Appearance.getColorScheme() === 'dark') {
        return Preferences.THEMES.onyx;
    }
    return Preferences.THEMES.denim;
}
