import {withObservables} from '@nozbe/watermelondb/react';
import React, {type ComponentType, createContext, useEffect, useState} from 'react';
import {Appearance} from 'react-native';
import {Uniwind} from 'uniwind';

import {Preferences} from '@plaatfm/core/constants';
import {queryThemePreferences} from '@plaatfm/core/queries/servers/preference';
import {updateThemeIfNeeded} from '@plaatfm/core/utils/theme';
import {getDefaultThemeByAppearance} from '@plaatfm/core/utils/theme/default';

import type {PreferenceModel} from '@plaatfm/core/database/models/server';
import type Database from '@nozbe/watermelondb/Database';

type Props = {
    children: React.ReactNode;
    themes: PreferenceModel[];
};

type WithThemeProps = {
    theme: Theme;
};

/** The three options the Appearance picker offers. Persisted in the theme preference. */
export type ThemeName = 'system' | 'light' | 'dark';

export function getThemeByName(name: ThemeName): Theme {
    if (name === 'dark') {
        return Preferences.THEMES.onyx;
    }
    if (name === 'light') {
        return Preferences.THEMES.denim;
    }
    return getDefaultThemeByAppearance();
}

/** The `name` of the single theme preference row this app stores per server. */
export const THEME_PREFERENCE_NAME = 'theme';

/** The selected option, read from the theme preference row. */
export function getThemeNameFromPreferences(themes: PreferenceModel[]): ThemeName {
    const theme = themes.find((t) => t.name === THEME_PREFERENCE_NAME) || themes[0];
    if (theme?.value) {
        try {
            const parsed = JSON.parse(theme.value) as {name?: ThemeName};
            if (parsed?.name === 'light' || parsed?.name === 'dark' || parsed?.name === 'system') {
                return parsed.name;
            }
        } catch {
            // no theme change
        }
    }
    return 'system';
}

const getTheme = (themes: PreferenceModel[]): Theme => {
    return getThemeByName(getThemeNameFromPreferences(themes));
};

export const ThemeContext = createContext(getDefaultThemeByAppearance());
const {Consumer, Provider} = ThemeContext;

const ThemeProvider = ({children, themes}: Props) => {
    const [theme, setTheme] = useState(() => {
        const name = getThemeNameFromPreferences(themes);
        Uniwind.setTheme(name);
        return getThemeByName(name);
    });

    useEffect(() => {
        const name = getThemeNameFromPreferences(themes);
        Uniwind.setTheme(name);
        const newTheme = getThemeByName(name);
        if (theme !== newTheme) {
            setTheme(newTheme);
        }

        const listener = Appearance.addChangeListener(() => {
            const currentName = getThemeNameFromPreferences(themes);
            Uniwind.setTheme(currentName);
            const nextTheme = getThemeByName(currentName);
            if (nextTheme !== theme) {
                setTheme(nextTheme);
            }
        });

        return () => listener.remove();
    }, [themes, theme]);

    useEffect(() => {
        updateThemeIfNeeded(theme);
    }, [theme]);

    return <Provider value={theme}>{children}</Provider>;
};

export function withTheme<T extends {theme: Theme}>(Component: ComponentType<T>): ComponentType<T> {
    return function ThemeComponent(props) {
        return <Consumer>{(theme: Theme) => <Component {...props} theme={theme} />}</Consumer>;
    };
}

export function useTheme(): Theme {
    return React.useContext(ThemeContext);
}

const enhancedThemeProvider = withObservables([], ({database}: {database: Database}) => ({
    themes: queryThemePreferences(database).observeWithColumns(['value']),
}));

export default enhancedThemeProvider(ThemeProvider);
