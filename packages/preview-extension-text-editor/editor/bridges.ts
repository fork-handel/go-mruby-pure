import {Collaboration} from '@tiptap/extension-collaboration';
import type {Editor} from '@tiptap/core';
import BridgeExtension from '@plaatfm/preview-extension-text-editor/bridge/BridgeExtension';
import type {EditorAction, EditorActionGroup} from '@plaatfm/preview-extension-text-editor/editor/useEditorActions';

/**
 * The opencloud actions, as bridges.
 *
 * `useEditorActions` already describes every action as `{ id, isActive,
 * isEnabled, toolbarAction }` over an `Editor`. A bridge is the same three
 * things split across the boundary: the command runs where the editor is, and
 * `isActive`/`isEnabled` are published out as state the toolbar reads. So one
 * bridge per action, built from the group tree rather than written by hand.
 */
export type ActionState = {
    /** `active.<id>` and `enabled.<id>` for every action, nested children too. */
    active: Record<string, boolean>;
    enabled: Record<string, boolean>;
};

/**
 * One action, flattened to what crosses the boundary. A DOM component's props
 * are JSON, so the closures stay with the editor and only the id travels --
 * the toolbar sends that id back to run it.
 */
export type ActionDescriptor = {
    id: string;
    title: string;
    description?: string;
    icon?: string;
    /** The action opens a panel the editor owns (search, emoji, table size). */
    opensPanel: boolean;
    children?: ActionDescriptor[];
};

export type ActionGroupDescriptor = {
    id: string;
    title: string;
    actions: ActionDescriptor[];
};

const describe = (action: EditorAction): ActionDescriptor => ({
    id: action.id,
    title: action.title,
    description: action.description,
    icon: action.icon,
    opensPanel: !!action.menuComponent,
    children: action.childActions?.map(describe),
});

/** The toolbar's shape, published once the strategy has resolved. */
export function describeGroups(groups: EditorActionGroup[]): ActionGroupDescriptor[] {
    return groups
        .map((group) => ({
            id: group.id,
            title: group.title,
            actions: group.actions.filter((action) => action.showInToolbar !== false).map(describe),
        }))
        .filter((group) => group.actions.length);
}

const walk = (actions: EditorAction[]): EditorAction[] =>
    actions.flatMap((action) => [action, ...walk(action.childActions ?? [])]);

/** One bridge publishing the active/enabled state of every action. */
export function createActionStateBridge(getGroups: () => EditorActionGroup[]) {
    return new BridgeExtension<ActionState, Record<string, never>, {type: string}>({
        forceName: 'actionState',
        extendEditorState: (editor: Editor) => {
            const state: ActionState = {active: {}, enabled: {}};
            for (const action of walk(getGroups().flatMap((group) => group.actions))) {
                state.active[action.id] = action.isActive?.(editor) ?? false;
                state.enabled[action.id] = action.isEnabled ? action.isEnabled(editor) : true;
            }
            return state;
        },
    });
}

export type RunActionMessage = {type: 'run-action'; payload: {id: string}};

/** Runs an action by id -- the toolbar's only command. */
export function createRunActionBridge(getGroups: () => EditorActionGroup[]) {
    return new BridgeExtension<
        Record<string, never>,
        {runAction: (id: string) => void},
        {type: string; payload?: {id: string}}
    >({
        forceName: 'runAction',
        onBridgeMessage: (editor, message) => {
            if (message.type !== 'run-action' || !message.payload) return false;
            const {id} = message.payload;
            const action = walk(getGroups().flatMap((group) => group.actions)).find((candidate) => candidate.id === id);
            action?.toolbarAction?.(editor);
            return true;
        },
        extendEditorInstance: (send) => ({
            runAction: (id: string) => send({type: 'run-action', payload: {id}}),
        }),
    });
}

export type YjsState = {
    /** `connecting` | `connected` | `disconnected` | `local`. */
    yjsStatus: string;
    /** One entry per remote peer, for the header bar's avatars. */
    peers: {name: string; color: string}[];
};

/**
 * Collaboration, as a bridge.
 *
 * The Y.Doc has to live where the editor lives, so the document and its
 * provider are built inside the editor and only their state crosses out. The
 * room and the token arrive as the bridge's own config, which is how tentap
 * passes per-bridge options to a bundle.
 */
export function createYjsBridge(document: unknown, field: string) {
    return new BridgeExtension<YjsState, Record<string, never>, {type: string}>({
        tiptapExtension: Collaboration.configure({
            document: document as never,
            field,
        }),
        forceName: 'collaboration',
    });
}
