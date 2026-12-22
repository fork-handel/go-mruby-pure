jest.mock('expo-router', () => ({
    router: {
        push: jest.fn(),
        replace: jest.fn(),
        back: jest.fn(),
        canGoBack: jest.fn(() => true),
        dismissAll: jest.fn(),
        dismissTo: jest.fn(),
        canDismiss: jest.fn(() => true),
        setParams: jest.fn(),
    },
}));

import {router} from 'expo-router';

import {Screens} from '@plaatfm/core/constants';
import {NavigationStore} from '@plaatfm/core/store/navigation_store';
import {
    closeEditor,
    dismissAllRoutesAndPopToScreen,
    folderHref,
    getExpoRouterPath,
    navigateToAccount,
    navigateToFilesSearch,
    navigateToPath,
    navigateToPublicLink,
    navigateToScreen,
    navigateToSearch,
    navigateToSpace,
    updateParams,
} from '@plaatfm/core/utils/navigation';

describe('navigation adapter', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    describe('getExpoRouterPath', () => {
        it('resolves unauthenticated screens', () => {
            expect(getExpoRouterPath(Screens.CHOOSER)).toBe('/(logged_out)/chooser');
            expect(getExpoRouterPath(Screens.SSO)).toBe('/(logged_out)/sso');
        });

        it('resolves home group screens', () => {
            expect(getExpoRouterPath(Screens.SEARCH)).toBe('/(logged_in)/(home)/search/list');
            expect(getExpoRouterPath(Screens.OPEN_CLOUD_MESH)).toBe('/(logged_in)/(home)/open-cloud-mesh');
        });

        it('resolves the home group root', () => {
            expect(getExpoRouterPath(Screens.HOME)).toBe('/(logged_in)/(home)');
        });

        it('resolves authenticated screens by default', () => {
            expect(getExpoRouterPath(Screens.DIALOG)).toBe('/(logged_in)/(dialog)');
            expect(getExpoRouterPath(Screens.ACTIONS)).toBe('/(logged_in)/actions');
        });
    });

    describe('navigateToScreen', () => {
        it('pushes the resolved path with JSON-encoded params', () => {
            expect(navigateToScreen(Screens.SEARCH, {q: '50% off'})).toBe(true);

            expect(router.push).toHaveBeenCalledWith({
                pathname: '/(logged_in)/(home)/search/list',
                params: {q: '"50\\u0025 off"'},
            });
        });

        it('uses replace when reset is true', () => {
            navigateToScreen(Screens.HOME, undefined, true);

            expect(router.replace).toHaveBeenCalledWith({
                pathname: '/(logged_in)/(home)',
                params: {},
            });
            expect(router.push).not.toHaveBeenCalled();
        });
    });

    describe('updateParams', () => {
        it('encodes params before setting them', () => {
            updateParams({channelId: 'abc123'});

            expect(router.setParams).toHaveBeenCalledWith({channelId: '"abc123"'});
        });
    });

    describe('dismissAllRoutesAndPopToScreen', () => {
        it('pops to the screen that is already in the stack', async () => {
            jest.spyOn(NavigationStore, 'isScreenInStack').mockReturnValue(true);

            await dismissAllRoutesAndPopToScreen(Screens.DIALOG, {driveId: 'd'});

            expect(router.dismissTo).toHaveBeenCalledWith('/(logged_in)/(dialog)');
            expect(router.setParams).toHaveBeenCalledWith({driveId: '"d"'});
        });

        it('resets to root and pushes when the screen is not in the stack', async () => {
            jest.spyOn(NavigationStore, 'isScreenInStack').mockReturnValue(false);

            await dismissAllRoutesAndPopToScreen(Screens.DIALOG);

            expect(router.dismissTo).toHaveBeenCalledWith('/(logged_in)/(home)');
            expect(router.push).toHaveBeenCalledWith({
                pathname: '/(logged_in)/(dialog)',
                params: {},
            });
        });
    });

    describe('navigateToPath', () => {
        it('pushes a product-owned path with JSON-encoded params', () => {
            expect(navigateToPath('/files/spaces/personal/folder', {q: '50% off'})).toBe(true);

            expect(router.push).toHaveBeenCalledWith({
                pathname: '/files/spaces/personal/folder',
                params: {q: '"50\\u0025 off"'},
            });
        });

        it('uses replace when reset is true', () => {
            navigateToPath('/account', undefined, true);

            expect(router.replace).toHaveBeenCalledWith({pathname: '/account', params: {}});
            expect(router.push).not.toHaveBeenCalled();
        });
    });

    describe('product route helpers', () => {
        it('builds a space path and trims trailing slashes', () => {
            navigateToSpace('personal', '/folder/');

            expect(router.push).toHaveBeenCalledWith({
                pathname: '/files/spaces/personal/folder',
                params: {},
            });
        });

        it('does nothing without a drive alias', () => {
            navigateToSpace(undefined, '/folder');

            expect(router.push).not.toHaveBeenCalled();
        });

        it('emits the canonical bare personal alias for real personal aliases', () => {
            navigateToSpace('personal/admin', '/folder');

            expect(router.push).toHaveBeenCalledWith({
                pathname: '/files/spaces/personal/folder',
                params: {},
            });
        });

        it('leaves project aliases unchanged in space paths', () => {
            navigateToSpace('project/test', '/folder');

            expect(router.push).toHaveBeenCalledWith({
                pathname: '/files/spaces/project/test/folder',
                params: {},
            });
        });

        it('resolves the folder that owns a file', () => {
            expect(folderHref('personal', '/a/b.txt')).toBe('/files/spaces/personal/a');
            expect(folderHref('personal', '/a')).toBe('/files/spaces/personal');
            expect(folderHref(undefined, '/a')).toBeUndefined();
        });

        it('resolves the folder that owns a file for a real personal alias', () => {
            expect(folderHref('personal/admin', '/a/b.txt')).toBe('/files/spaces/personal/a');
        });

        it('closes an editor back to its folder with replace', () => {
            closeEditor('personal', '/a/b.txt');

            expect(router.replace).toHaveBeenCalledWith({
                pathname: '/files/spaces/personal/a',
                params: {},
            });
        });

        it('encodes the app-level search term and page', () => {
            navigateToSearch('50% off', 2);

            expect(router.push).toHaveBeenCalledWith({
                pathname: '/search/list/2',
                params: {q: '"50\\u0025 off"'},
            });
        });

        it('encodes the files search term', () => {
            navigateToFilesSearch('report');

            expect(router.push).toHaveBeenCalledWith({
                pathname: '/files/search/list',
                params: {term: '"report"'},
            });
        });

        it('appends the target path to public links', () => {
            navigateToPublicLink('s', 'tok', '/a/b/');

            expect(router.push).toHaveBeenCalledWith({
                pathname: '/s/tok/a/b',
                params: {},
            });
        });

        it('navigates to the account route', () => {
            navigateToAccount();

            expect(router.push).toHaveBeenCalledWith({pathname: '/account', params: {}});
        });
    });
});
