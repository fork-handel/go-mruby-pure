// Plaat.fm adaptation of Mattermost Mobile's test/intl-test-helper.tsx.
// Plaat.fm has no react-intl/@i18n layer, so the IntlProvider wrappers are
// dropped; the provider composition (database, theme, safe area, server URL)
// and the testing-library re-export are kept.

import {DatabaseProvider} from '@nozbe/watermelondb/react';
import {render, type RenderOptions} from '@testing-library/react-native';
import React, {type ReactElement} from 'react';
import {SafeAreaProvider} from 'react-native-safe-area-context';

import ServerUrlProvider from '@plaatfm/core/context/server';
import {ThemeContext} from '@plaatfm/core/context/theme';
import {getDefaultThemeByAppearance} from '@plaatfm/core/utils/theme/default';

import type Database from '@nozbe/watermelondb/Database';

type EverythingOptions = {
    database?: Database;
    serverUrl?: string;
};

export function wrapperWithEverything({database, serverUrl}: EverythingOptions = {}) {
    function Wrapper({children}: {children: React.ReactNode}) {
        let wrapper = (
            <ThemeContext.Provider value={getDefaultThemeByAppearance()}>
                <SafeAreaProvider>{children}</SafeAreaProvider>
            </ThemeContext.Provider>
        );

        if (database) {
            wrapper = <DatabaseProvider database={database}>{wrapper}</DatabaseProvider>;
        }

        if (serverUrl) {
            wrapper = (
                <ServerUrlProvider server={{displayName: serverUrl, url: serverUrl}}>{wrapper}</ServerUrlProvider>
            );
        }

        return wrapper;
    }

    return Wrapper;
}

export function renderWithTheme(ui: ReactElement, renderOptions?: RenderOptions) {
    function Wrapper({children}: {children: React.ReactNode}) {
        return (
            <ThemeContext.Provider value={getDefaultThemeByAppearance()}>
                <SafeAreaProvider>{children}</SafeAreaProvider>
            </ThemeContext.Provider>
        );
    }

    return render(ui, {wrapper: Wrapper, ...renderOptions});
}

export function renderWithEverything(
    ui: ReactElement,
    {database, serverUrl, ...renderOptions}: EverythingOptions & RenderOptions = {},
) {
    return render(ui, {wrapper: wrapperWithEverything({database, serverUrl}), ...renderOptions});
}

// eslint-disable-next-line no-duplicate-imports
export * from '@testing-library/react-native';
