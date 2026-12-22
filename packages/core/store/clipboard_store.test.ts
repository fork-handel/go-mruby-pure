import type {Resource} from '@plaatfm/core/client/rest/webdav';

import {
    clearClipboard,
    copyToClipboard,
    cutToClipboard,
    getClipboard,
    hasClipboard,
    isCut,
    subject,
} from '@plaatfm/core/store/clipboard_store';

const res = (id: string) => ({id, name: id, path: `/${id}`, type: 'file'}) as unknown as Resource;

describe('clipboard_store', () => {
    beforeEach(() => subject.next({action: null, driveId: null, resources: []}));

    it('copies resources into the clipboard', () => {
        copyToClipboard('d1', [res('a')]);
        expect(getClipboard()).toMatchObject({action: 'copy', driveId: 'd1'});
        expect(getClipboard().resources.map((r) => r.id)).toEqual(['a']);
        expect(hasClipboard()).toBe(true);
    });

    it('cuts resources and reports isCut', () => {
        cutToClipboard('d1', [res('a'), res('b')]);
        expect(getClipboard().action).toBe('cut');
        expect(isCut('a')).toBe(true);
        expect(isCut('b')).toBe(true);
        expect(isCut('c')).toBe(false);
    });

    it('clearClipboard empties the buffer', () => {
        copyToClipboard('d1', [res('a')]);
        clearClipboard();
        expect(hasClipboard()).toBe(false);
        expect(getClipboard()).toEqual({action: null, driveId: null, resources: []});
    });

    it('never mutates in place: each change emits a new state', () => {
        copyToClipboard('d1', [res('a')]);
        const before = getClipboard();
        cutToClipboard('d2', [res('b')]);
        expect(getClipboard()).not.toBe(before);
        expect(before.action).toBe('copy');
        expect(getClipboard().action).toBe('cut');
    });

    it('notifies subscribers on every change', () => {
        const seen: Array<string | null> = [];
        const sub = subject.subscribe((s) => seen.push(s.action));
        copyToClipboard('d1', [res('a')]);
        clearClipboard();
        sub.unsubscribe();
        expect(seen).toEqual([null, 'copy', null]);
    });
});
