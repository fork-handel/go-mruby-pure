import {
    getNotificationsState,
    getNotificationsSubject,
    removeNotifications,
    setNotifications,
    setNotificationsState,
} from '@plaatfm/core/store/notifications_store';

import type {Notification} from '@plaatfm/core/client/rest/ocs';

const A = 'https://a.example';
const B = 'https://b.example';

const n = (id: string, datetime = '2026-01-01T00:00:00Z'): Notification => ({
    notification_id: id,
    app: 'files',
    datetime,
    message: id,
    messageRich: '',
    messageRichParameters: {},
    object_id: id,
    object_type: 'file',
    subject: id,
    subjectRich: '',
    subjectRichParameters: {},
    user: 'u1',
});

describe('notifications_store', () => {
    beforeEach(() => {
        removeNotifications(A);
        removeNotifications(B);
    });

    it('starts empty and not loading per server', () => {
        expect(getNotificationsState(A)).toEqual({notifications: [], loading: false});
        expect(getNotificationsState(B)).toEqual({notifications: [], loading: false});
    });

    it('keys state by server: a write for one server leaves the other untouched', () => {
        setNotifications(A, [n('a')]);
        setNotificationsState(B, {loading: true});

        expect(getNotificationsState(A)).toEqual({notifications: [n('a')], loading: false});
        expect(getNotificationsState(B)).toEqual({notifications: [], loading: true});
    });

    it('returns the same subject for the same server and different ones per server', () => {
        expect(getNotificationsSubject(A)).toBe(getNotificationsSubject(A));
        expect(getNotificationsSubject(A)).not.toBe(getNotificationsSubject(B));
    });

    it('never mutates in place: each change emits a new state', () => {
        setNotifications(A, [n('a')]);
        const before = getNotificationsState(A);
        const beforeList = before.notifications;

        setNotifications(A, [n('a'), n('b')]);

        expect(getNotificationsState(A)).not.toBe(before);
        expect(getNotificationsState(A).notifications).not.toBe(beforeList);
        expect(beforeList).toHaveLength(1);
        expect(getNotificationsState(A).notifications).toHaveLength(2);
    });

    it('notifies subscribers on every change, and only for their server', () => {
        const seenA: number[] = [];
        const seenB: number[] = [];
        const subA = getNotificationsSubject(A).subscribe((s) => seenA.push(s.notifications.length));
        const subB = getNotificationsSubject(B).subscribe((s) => seenB.push(s.notifications.length));

        setNotifications(A, [n('a')]);
        setNotificationsState(A, {loading: true});
        setNotifications(B, [n('b')]);

        subA.unsubscribe();
        subB.unsubscribe();
        expect(seenA).toEqual([0, 1, 1]);
        expect(seenB).toEqual([0, 1]);
    });

    it('does not emit a no-op write', () => {
        setNotifications(A, [n('a')]);
        const seen: number[] = [];
        const sub = getNotificationsSubject(A).subscribe((s) => seen.push(s.notifications.length));

        setNotificationsState(A, {notifications: getNotificationsState(A).notifications});

        sub.unsubscribe();
        expect(seen).toEqual([1]);
    });

    it('removeNotifications drops one server and leaves the others', () => {
        setNotifications(A, [n('a')]);
        setNotifications(B, [n('b')]);

        removeNotifications(A);

        expect(getNotificationsState(A)).toEqual({notifications: [], loading: false});
        expect(getNotificationsState(B).notifications).toEqual([n('b')]);
    });
});
