import {NavigationStore} from '@plaatfm/core/store/navigation_store';

describe('navigation_store', () => {
    beforeEach(() => {
        NavigationStore.reset();
    });

    it('mirrors the screen stack from navigation state', () => {
        NavigationStore.updateFromNavigationState({
            index: 0,
            routes: [
                {
                    key: 'files-1',
                    state: {
                        index: 0,
                        routes: [{key: 'spaces-2', state: {index: 0, routes: [{key: 'personal-3'}]}}],
                    },
                },
            ],
        });

        expect(NavigationStore.getScreensInStack()).toEqual(['files', 'spaces', 'personal']);
        expect(NavigationStore.getVisibleScreen()).toBe('personal');
    });

    it('reads the active tab only', () => {
        NavigationStore.updateFromNavigationState({
            type: 'tab',
            index: 1,
            routes: [{key: 'search-1'}, {key: 'account-2'}],
        });

        expect(NavigationStore.getScreensInStack()).toEqual(['account']);
    });

    it('does not notify when the stack is unchanged', () => {
        const state = {index: 0, routes: [{key: 'files-1'}]};
        NavigationStore.updateFromNavigationState(state);

        const emitted: unknown[] = [];
        const sub = NavigationStore.state$.subscribe((value) => emitted.push(value));

        NavigationStore.updateFromNavigationState(state);
        expect(emitted).toHaveLength(1); // BehaviorSubject's current value only

        NavigationStore.updateFromNavigationState({index: 0, routes: [{key: 'files-1'}, {key: 'dialog-2'}]});
        expect(emitted).toHaveLength(2);

        sub.unsubscribe();
    });

    it('answers isScreenInStack and isModalOpen', () => {
        NavigationStore.updateFromNavigationState({
            index: 0,
            routes: [{key: 'files-1'}, {key: '(modals)/dialog-2'}],
        });

        expect(NavigationStore.isScreenInStack('files')).toBe(true);
        expect(NavigationStore.isScreenInStack('account')).toBe(false);
        expect(NavigationStore.isModalOpen()).toBe(true);
    });
});
