// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {encode} from 'base-64';
import {Platform} from 'react-native';

import CookieManager, {type Cookie} from '@plaatfm/core/utils/cookie_manager';

export async function getCSRFFromCookie(url: string) {
    const cookies = await CookieManager.get(url, false);
    return cookies.MMCSRF?.value;
}

export async function clearCookies(serverUrl: string, webKit: boolean) {
    try {
        const cookies = await CookieManager.get(serverUrl, webKit);
        const values = Object.values(cookies);
        await Promise.all(values.map((cookie: Cookie) => CookieManager.clearByName(serverUrl, cookie.name, webKit)));
    } catch (error) {
        // Nothing to clear
    }
}

export async function clearCookiesForServer(serverUrl: string) {
    if (Platform.OS === 'ios') {
        clearCookies(serverUrl, false);
        clearCookies(serverUrl, true);
    } else if (Platform.OS === 'android') {
        CookieManager.flush();
    }
}

/** URL-safe base64 for cache keys and ids. UTF-8 safe. */
export const urlSafeBase64Encode = (str: string): string => {
    // 'buffer' is only a transitive dep and resolves undefined on web, and
    // base-64's encode is Latin-1 only (btoa) -- so UTF-8 encode first, then
    // treat the bytes as a Latin-1 string. Same output as Buffer.from(str,
    // 'utf8').toString('base64') for every input.
    const bytes = new TextEncoder().encode(str);
    let binary = '';
    for (let i = 0; i < bytes.length; i += 0x8000) {
        binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    }
    const encoded = encode(binary);
    return encoded.replace(/\+/g, '-').replace(/\//g, '_');
};
