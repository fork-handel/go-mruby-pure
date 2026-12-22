import {Linking} from 'react-native';

import {getActiveServerUrl, getServerCredentials} from '@plaatfm/core/utils/credentials';

import {
    determineInitialExpoRoute,
    determineRouteFromLaunchProps,
    getLaunchPropsFromDeepLink,
    parseDeepLink,
} from '@plaatfm/core/auth/launch';

import type {LaunchProps} from '@plaatfm/core/types/launch';

jest.mock('@plaatfm/core/utils/credentials', () => ({
    getActiveServerUrl: jest.fn(),
    getServerCredentials: jest.fn(),
}));
jest.mock('@plaatfm/core/commands/remote/entry', () => ({fetchAppEntryData: jest.fn()}));
// e2e_sign_in pulls remote/session → network_manager → the real
// @mattermost/react-native-network-client, which registers a
// NativeEventEmitter at import and needs a native runtime.
jest.mock('@plaatfm/core/auth/e2e_sign_in', () => ({signInFromLaunchArgs: jest.fn()}));

const mockServer = (serverUrl?: string) => jest.mocked(getActiveServerUrl).mockResolvedValue(serverUrl ?? '');

const mockInitialUrl = (url: string | null) => jest.spyOn(Linking, 'getInitialURL').mockResolvedValue(url);

describe('parseDeepLink', () => {
    it('parses universal links by pathname', () => {
        expect(parseDeepLink('https://cloud.example.com/f/abc')).toMatchObject({
            type: 'route',
            data: {pathname: '/f/abc', params: {}, fullPath: '/f/abc'},
        });
    });

    it('parses app-scheme links, where the first segment is the host', () => {
        expect(parseDeepLink('opencloud://s/token/folder')).toMatchObject({
            type: 'route',
            data: {pathname: '/s/token/folder'},
        });
    });

    it('keeps the query on params and fullPath', () => {
        expect(parseDeepLink('https://cloud.example.com/f/abc?details=1&q=50%25')).toMatchObject({
            type: 'route',
            data: {
                pathname: '/f/abc',
                params: {details: '1', q: '50%'},
                fullPath: '/f/abc?details=1&q=50%25',
            },
        });
    });

    it('is invalid for routes this app does not open', () => {
        expect(parseDeepLink('opencloud://pb/set/x')).toEqual({type: 'invalid', url: 'opencloud://pb/set/x'});
        expect(parseDeepLink('not a url')).toMatchObject({type: 'invalid'});
    });
});

describe('getLaunchPropsFromDeepLink', () => {
    it('marks an unrecognised link as a launch error', () => {
        expect(getLaunchPropsFromDeepLink('opencloud://pb/set/x')).toMatchObject({
            launchType: 'deeplink',
            launchError: true,
        });
    });
});

describe('determineRouteFromLaunchProps', () => {
    const serverUrl = 'https://server-1.com';
    const props: LaunchProps = {launchType: 'normal', serverUrl, coldStart: false};

    beforeEach(() => {
        jest.mocked(getServerCredentials).mockResolvedValue({token: 'token1'} as ServerCredential);
    });

    it('routes to home when the server has credentials', async () => {
        await expect(determineRouteFromLaunchProps(props)).resolves.toEqual({
            route: '/(logged_in)/(home)',
        });
    });

    it('routes to login when the server has no credentials', async () => {
        jest.mocked(getServerCredentials).mockResolvedValue(null);

        await expect(determineRouteFromLaunchProps(props)).resolves.toEqual({
            route: '/(logged_out)',
        });
    });

    it('follows a deep link destination once authenticated', async () => {
        const launchProps = {...props, ...getLaunchPropsFromDeepLink('https://cloud.example.com/f/abc')};

        await expect(determineRouteFromLaunchProps(launchProps)).resolves.toEqual({
            route: '/f/abc',
            params: {},
        });
    });

    it('carries a gated deep link through login', async () => {
        jest.mocked(getServerCredentials).mockResolvedValue(null);
        const launchProps = {...props, ...getLaunchPropsFromDeepLink('https://cloud.example.com/f/abc?details=1')};

        await expect(determineRouteFromLaunchProps(launchProps)).resolves.toEqual({
            route: '/(logged_out)',
            params: {redirectUrl: '/f/abc?details=1'},
        });
    });

    it('routes anonymous deep links even without credentials', async () => {
        const publicLink = {...props, ...getLaunchPropsFromDeepLink('https://cloud.example.com/s/token/folder')};
        const ocmLink = {...props, ...getLaunchPropsFromDeepLink('https://cloud.example.com/o/token')};
        const webfinger = {...props, ...getLaunchPropsFromDeepLink('https://cloud.example.com/webfinger')};

        await expect(determineRouteFromLaunchProps(publicLink)).resolves.toMatchObject({route: '/s/token/folder'});
        await expect(determineRouteFromLaunchProps(ocmLink)).resolves.toMatchObject({route: '/o/token'});
        await expect(determineRouteFromLaunchProps(webfinger)).resolves.toMatchObject({route: '/webfinger'});
    });
});

describe('determineInitialExpoRoute', () => {
    beforeEach(() => {
        jest.mocked(getServerCredentials).mockResolvedValue({token: 'token1'} as ServerCredential);
    });

    it('routes a deep link to its path when signed in', async () => {
        mockServer('https://server-1.com');
        mockInitialUrl('https://cloud.example.com/f/abc');

        await expect(determineInitialExpoRoute()).resolves.toEqual({route: '/f/abc', params: {}});
    });

    it('routes a gated deep link to login with its destination', async () => {
        mockServer(undefined);
        mockInitialUrl('https://cloud.example.com/f/abc');

        await expect(determineInitialExpoRoute()).resolves.toEqual({
            route: '/(logged_out)',
            params: {redirectUrl: '/f/abc'},
        });
    });

    it('falls back to home for a normal launch with a server', async () => {
        mockServer('https://server-1.com');
        mockInitialUrl(null);

        await expect(determineInitialExpoRoute()).resolves.toEqual({route: '/(logged_in)/(home)'});
    });

    it('falls back to the login stack for a normal launch without a server', async () => {
        mockServer(undefined);
        mockInitialUrl(null);

        await expect(determineInitialExpoRoute()).resolves.toEqual({route: '/(logged_out)'});
    });
});
