// Web stand-in for the `@preeternal/react-native-cookie-manager` calls used by
// `src/utils/security.ts`. The browser owns the cookie jar: page script can
// only see non-HttpOnly cookies for the page's own origin (`document.cookie`),
// and cannot clear another origin's cookies at all. So `get` returns what is
// visible (cross-origin servers yield nothing, i.e. no CSRF cookie -- same as
// a fresh native install) and clearing is best effort.
import type {Cookie, Cookies} from '@preeternal/react-native-cookie-manager';

export type {Cookie, Cookies};

const sameOrigin = (url: string) => {
    try {
        return typeof location !== 'undefined' && new URL(url).origin === location.origin;
    } catch {
        return false;
    }
};

const visibleCookies = (): Cookies => {
    const cookies: Cookies = {};
    if (typeof document === 'undefined' || !document.cookie) {
        return cookies;
    }
    for (const part of document.cookie.split(';')) {
        const eq = part.indexOf('=');
        if (eq < 0) {
            continue;
        }
        const name = part.slice(0, eq).trim();
        const value = decodeURIComponent(part.slice(eq + 1).trim());
        cookies[name] = {name, value} as Cookie;
    }
    return cookies;
};

const CookieManager = {
    get: async (url: string, _useWebKit?: boolean): Promise<Cookies> => {
        return sameOrigin(url) ? visibleCookies() : {};
    },
    clearByName: async (url: string, name: string, _useWebKit?: boolean): Promise<boolean> => {
        if (!sameOrigin(url) || typeof document === 'undefined') {
            return false;
        }
        document.cookie = `${encodeURIComponent(name)}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/`;
        return true;
    },
    flush: async (): Promise<void> => undefined,
};

export default CookieManager;
