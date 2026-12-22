import {
    addUpload,
    clearFinished,
    dismissSettled,
    findUpload,
    getUploads,
    nextQueuedUpload,
    subject,
    updateUpload,
} from '@plaatfm/core/store/uploads_store';

const task = (id: string) => ({
    id,
    serverUrl: 'https://srv.test',
    driveId: 'd',
    path: `/f/${id}`,
    folder: '/f',
    name: id,
    size: 1,
    tus: null,
});

describe('uploads_store', () => {
    beforeEach(() => subject.next([]));

    it('adds a task as queued with no progress', () => {
        addUpload(task('a'));
        expect(findUpload('a')).toMatchObject({status: 'queued', progress: 0});
    });

    it('stores serverUrl and tus snapshot for the originating server', () => {
        addUpload({...task('a'), tus: {maxChunkSize: 1, methodOverride: true, creationWithUpload: false}});
        expect(findUpload('a')).toMatchObject({
            serverUrl: 'https://srv.test',
            tus: {maxChunkSize: 1, methodOverride: true, creationWithUpload: false},
        });
    });

    it('never mutates in place: each change emits a new array and new task object', () => {
        addUpload(task('a'));
        const before = getUploads();
        const beforeTask = before[0];

        updateUpload('a', {progress: 0.5});

        expect(getUploads()).not.toBe(before);
        expect(getUploads()[0]).not.toBe(beforeTask);
        expect(beforeTask.progress).toBe(0);
        expect(findUpload('a')?.progress).toBe(0.5);
    });

    it('notifies subscribers on every change', () => {
        const seen: number[] = [];
        const sub = subject.subscribe((list) => seen.push(list.length));
        addUpload(task('a'));
        addUpload(task('b'));
        sub.unsubscribe();
        expect(seen).toEqual([0, 1, 2]);
    });

    it('picks the first queued task', () => {
        addUpload(task('a'));
        addUpload(task('b'));
        updateUpload('a', {status: 'uploading'});
        expect(nextQueuedUpload()?.id).toBe('b');
    });

    it('clearFinished drops only done; dismissSettled drops done and error', () => {
        ['a', 'b', 'c'].forEach((id) => addUpload(task(id)));
        updateUpload('a', {status: 'done'});
        updateUpload('b', {status: 'error'});

        clearFinished();
        expect(getUploads().map((u) => u.id)).toEqual(['b', 'c']);

        dismissSettled();
        expect(getUploads().map((u) => u.id)).toEqual(['c']);
    });
});
