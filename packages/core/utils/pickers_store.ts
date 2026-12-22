import {BehaviorSubject} from 'rxjs';
import type {Resource} from '@plaatfm/core/client/rest/webdav';

export type PickerRequest =
    | {kind: 'location'; driveId: string; initialPath: string; submitButtonTitle?: string}
    | {kind: 'file'; driveId: string; initialPath: string; allowedFileTypes: string[]}
    | {kind: 'saveAs'; driveId: string; initialPath: string; originalResourceName: string};

export type PickerResult = string | Resource | {path: string; fileName: string} | null;

export type PickerState = {request: PickerRequest | null};

const defaultState: PickerState = {request: null};

export const subject = new BehaviorSubject<PickerState>(defaultState);

export const getPickerState = () => subject.value;

export const getPickerRequest = () => subject.value.request;

// Kept out of the subject; snapshots are not rendered and this must not notify.
let resolver: ((value: PickerResult) => void) | null = null;

function open<T extends PickerResult>(request: PickerRequest): Promise<T> {
    return new Promise<T>((resolve) => {
        settlePicker(null); // a picker opened over another one cancels it
        resolver = resolve as (value: PickerResult) => void;
        subject.next({request});
    });
}

/** Resolves the pending request, if there still is one. Idempotent. */
export function settlePicker(value: PickerResult) {
    const pending = resolver;
    resolver = null;
    subject.next({request: null});
    pending?.(value);
}

/** A destination folder for move/copy — resolves its path, or null on cancel. */
export const pickLocation = (driveId: string, initialPath = '/', submitButtonTitle?: string) =>
    open<string | null>({kind: 'location', driveId, initialPath, submitButtonTitle});

/** useFileActionsOpenWithApp.ts's picker: a file to open, or null on cancel. */
export const pickFile = (driveId: string, initialPath: string, allowedFileTypes: string[] = []) =>
    open<Resource | null>({kind: 'file', driveId, initialPath, allowedFileTypes});

/** A destination folder plus a file name, or null on cancel. */
export const pickSaveAs = (driveId: string, initialPath: string, originalResourceName: string) =>
    open<{path: string; fileName: string} | null>({
        kind: 'saveAs',
        driveId,
        initialPath,
        originalResourceName,
    });
