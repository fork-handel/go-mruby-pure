import {getAppBar, pathNavigator, setAppBar, subject} from '@plaatfm/core/store/app_bar_store';

describe('app_bar_store', () => {
    beforeEach(() => {
        subject.next({root: '', path: '/', views: []});
        delete pathNavigator.navigate;
    });

    it('setAppBar publishes the new state', () => {
        setAppBar({
            root: 'Personal',
            rootType: 'home',
            path: '/docs',
            driveId: 'd1',
            views: [{name: 'list', label: 'List'}],
        });

        expect(getAppBar()).toEqual({
            root: 'Personal',
            rootType: 'home',
            path: '/docs',
            driveId: 'd1',
            views: [{name: 'list', label: 'List'}],
        });
    });

    it('emits a new state object on changes', () => {
        const before = getAppBar();
        setAppBar({root: 'A', path: '/', views: []});
        expect(getAppBar()).not.toBe(before);
        expect(before.root).toBe('');
    });

    it('pathNavigator is a plain mutable holder (not reactive state)', () => {
        const navigate = jest.fn();
        pathNavigator.navigate = navigate;
        expect(pathNavigator.navigate).toBe(navigate);
        // changing navigator does not affect subject
        expect(getAppBar()).toEqual({root: '', path: '/', views: []});
    });
});
