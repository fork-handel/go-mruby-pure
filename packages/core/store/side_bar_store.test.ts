import {
    closeSideBar,
    getSideBar,
    openSideBar,
    openSideBarPanel,
    setSideBarForceOpen,
    subject,
    toggleSideBar,
} from '@plaatfm/core/store/side_bar_store';

describe('side_bar_store', () => {
    beforeEach(() => {
        subject.next({open: false, activePanel: 'details', forceOpen: null});
    });

    it('toggles open', () => {
        toggleSideBar();
        expect(getSideBar().open).toBe(true);
        toggleSideBar();
        expect(getSideBar().open).toBe(false);
    });

    it('opens panel and sets open', () => {
        openSideBarPanel('activity');
        expect(getSideBar()).toMatchObject({open: true, activePanel: 'activity'});
    });

    it('sets forceOpen', () => {
        setSideBarForceOpen(true);
        expect(getSideBar().forceOpen).toBe(true);
        setSideBarForceOpen(null);
        expect(getSideBar().forceOpen).toBe(null);
    });
});
