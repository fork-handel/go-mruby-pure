import {BehaviorSubject} from 'rxjs';

export type UploadStatus = 'queued' | 'uploading' | 'done' | 'error';

export type UploadTusOptions = {
    maxChunkSize: number;
    methodOverride: boolean;
    creationWithUpload: boolean;
};

export type UploadTask = {
    id: string;
    serverUrl: string;
    driveId: string;

    /** Target path inside the drive, including the file name. */
    path: string;

    /** The folder half of `path`, which is what a tus upload is created against. */
    folder: string;
    name: string;
    size: number;

    /** Source mtime, passed through so the server keeps it. */
    mtime?: number;

    /** 0–1. */
    progress: number;
    status: UploadStatus;
    error?: string;

    /** Captured at enqueue time so account switches don't change upload transport. */
    tus: UploadTusOptions | null;
};

/**
 * Category B (process-local, not server data): an upload must outlive the
 * screen that started it, and nothing about it is persisted. Same shape as
 * refs/mattermost-mobile/app/store/fetching_thread_store.ts -- a
 * BehaviorSubject holding immutable state; every change is a `next()` with a
 * new array, never an in-place mutation. Read it in React through
 * `useUploads()` (src/hooks/uploads.ts).
 */
export const subject = new BehaviorSubject<UploadTask[]>([]);

export const getUploads = () => subject.value;

export const findUpload = (id: string) => subject.value.find((u) => u.id === id);

export const nextQueuedUpload = () => subject.value.find((u) => u.status === 'queued');

export const activeUploads = () => subject.value.filter((u) => u.status !== 'done');

export function addUpload(task: Omit<UploadTask, 'progress' | 'status'>) {
    const entry: UploadTask = {...task, progress: 0, status: 'queued'};
    subject.next([...subject.value, entry]);
    return entry;
}

export function updateUpload(id: string, patch: Partial<Omit<UploadTask, 'id'>>) {
    subject.next(subject.value.map((u) => (u.id === id ? {...u, ...patch} : u)));
}

export function clearFinished() {
    subject.next(subject.value.filter((u) => u.status !== 'done'));
}

/** Removes everything no longer running: done and failed alike. */
export function dismissSettled() {
    subject.next(subject.value.filter((u) => u.status === 'queued' || u.status === 'uploading'));
}
