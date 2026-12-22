// Vendored from 10play/10tap-editor (src/web/statePublisher.ts), MIT.

import type {Editor} from '@tiptap/core';
import type BridgeExtension from '@plaatfm/preview-extension-text-editor/bridge/BridgeExtension';

export const DEFAULT_STATE_UPDATE_DEBOUNCE_MS = 10;

/** Merged `extendEditorState` of every bridge, later bridges winning. */
export function collectBridgeState(editor: Editor, bridges: readonly BridgeExtension[]): Record<string, unknown> {
    return bridges.reduce<Record<string, unknown>>(
        (state, bridge) => (bridge.extendEditorState ? Object.assign(state, bridge.extendEditorState(editor)) : state),
        {},
    );
}

export type BridgeStateValues = Record<string, unknown>;

export interface StatePublisher {
    /** Posts the full state now, cancelling any scheduled update. */
    publishNow(editor: Editor): void;
    /** Posts the state after `debounceMs` without further calls. */
    schedule(editor: Editor): void;
    cancel(): void;
}

/**
 * Publishes the merged state. Scheduled updates are dropped until the first
 * `publishNow`, so nothing is sent before the editor has one.
 */
export function createStatePublisher(
    post: (state: BridgeStateValues) => void,
    getBridges: () => readonly BridgeExtension[],
    debounceMs: number = DEFAULT_STATE_UPDATE_DEBOUNCE_MS,
): StatePublisher {
    let timer: ReturnType<typeof setTimeout> | undefined;
    let started = false;

    const cancel = () => {
        clearTimeout(timer);
        timer = undefined;
    };

    const publishNow = (editor: Editor) => {
        cancel();
        started = true;
        if (editor.isDestroyed) return;
        post(collectBridgeState(editor, getBridges()));
    };

    return {
        publishNow,
        schedule(editor) {
            if (!started) return;
            cancel();
            timer = setTimeout(() => publishNow(editor), debounceMs);
        },
        cancel,
    };
}
