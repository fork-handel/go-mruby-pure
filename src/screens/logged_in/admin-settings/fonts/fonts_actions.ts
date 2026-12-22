import type {File as FsFile} from 'expo-file-system';

import DatabaseManager from '@plaatfm/core/database/manager';
import {deleteOfficeFont, fetchOfficeFonts, uploadOfficeFont} from '@plaatfm/core/commands/remote/office';
import {getFontsState, setFontsState} from '@/screens/logged_in/admin-settings/fonts/fonts_store';

import type {Font} from '@/screens/logged_in/admin-settings/fonts/fonts';

async function activeServerUrl() {
    const serverUrl = await DatabaseManager.getActiveServerUrl();
    if (!serverUrl) {
        throw new Error('No active server');
    }
    return serverUrl;
}

export async function fetchFonts() {
    setFontsState({loading: true});
    try {
        const {fonts, error} = await fetchOfficeFonts(await activeServerUrl());
        if (error) {
            throw error;
        }
        setFontsState({fonts: fonts ?? [], loading: false, loaded: true});
        return {fonts};
    } catch (error) {
        setFontsState({loading: false, loaded: true});
        return {error};
    }
}

export async function uploadFont(file: File | FsFile) {
    const {error} = await uploadOfficeFont(await activeServerUrl(), file);
    if (error) {
        throw error;
    }
    return fetchFonts();
}

export async function deleteFont(font: Font) {
    const {error} = await deleteOfficeFont(await activeServerUrl(), font);
    if (error) {
        throw error;
    }
    setFontsState({fonts: getFontsState().fonts.filter((f) => f.file !== font.file)});
    return {font};
}
