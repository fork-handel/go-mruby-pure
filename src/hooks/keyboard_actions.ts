import {useEffect} from 'react';
import {Platform} from 'react-native';
import {clearClipboard, copyToClipboard, cutToClipboard, getClipboard} from '@plaatfm/core/store/clipboard_store';
import {clearSelection, getActiveSelection, replaceSelection} from '@plaatfm/core/store/selection_store';
import {joinPath} from '@plaatfm/core/utils/path';
import {request} from '@plaatfm/extension-system/bus';

import type {MenuSelection} from '@plaatfm/extension-system/menuItem';

type Modifier = 'ctrl' | 'shift';

type KeyboardAction = {
    key: string;
    modifiers?: Modifier[];
    run: (selection: MenuSelection) => void;
};

const EDITABLE_TAGS = new Set(['INPUT', 'TEXTAREA']);

function moveSelection(selection: MenuSelection, step: number) {
    const list = selection.resources;
    if (!list.length) return;
    const {owner, resources} = getActiveSelection();
    const lastId = resources.at(-1)?.id;
    const index = list.findIndex((r) => r.id === lastId);
    const next = index === -1 ? 0 : Math.min(Math.max(index + step, 0), list.length - 1);
    replaceSelection(owner, [list[next]]);
}

/** Pastes the clipboard into the open folder. Cutting across spaces is not possible server-side, so it is left to the menu. */
async function paste(selection: MenuSelection) {
    const {action, driveId: sourceDriveId, resources} = getClipboard();
    if (!sourceDriveId || !resources.length) return;
    const sameDrive = sourceDriveId === selection.driveId;
    if (!sameDrive && action === 'cut') return;

    await Promise.all(
        resources.map((resource) => {
            const to = joinPath(selection.path, resource.name);
            if (!sameDrive) return request('file.paste', [sourceDriveId, resource.path, selection.driveId, to]);
            return request(action === 'cut' ? 'file.move' : 'file.copy', [selection.driveId, resource.path, to]);
        }),
    );
    clearClipboard();
}

/**
 * Desktop keyboard shortcuts, ported from web-app-files/src/composables/keyboardActions/
 * {useKeyboardFileActions,useKeyboardFileNavigation,useKeyboardFileSpaceActions}.ts: select all,
 * deselect, delete, copy/cut/paste, arrow navigation. Everything that changes files goes through
 * the extension bus, the same requests the menu items make.
 */
const KEYBOARD_ACTIONS: KeyboardAction[] = [
    {
        key: 'a',
        modifiers: ['ctrl'],
        run: (selection) => replaceSelection(getActiveSelection().owner, selection.resources),
    },
    {key: 'Escape', run: () => clearSelection(getActiveSelection().owner)},
    {
        key: 'Delete',
        run: (selection) => {
            const resources = getActiveSelection().resources;
            if (!resources.length) return;
            void request('file.navigate', [
                '/files/delete',
                {
                    driveId: selection.driveId,
                    paths: resources.map((r) => r.path),
                    ids: resources.map((r) => r.id),
                    names: resources.map((r) => r.name),
                },
            ]);
        },
    },
    {
        key: 'c',
        modifiers: ['ctrl'],
        run: (selection) => {
            const resources = getActiveSelection().resources;
            if (resources.length) copyToClipboard(selection.driveId, resources);
        },
    },
    {
        key: 'x',
        modifiers: ['ctrl'],
        run: (selection) => {
            const resources = getActiveSelection().resources;
            if (resources.length) cutToClipboard(selection.driveId, resources);
        },
    },
    {key: 'v', modifiers: ['ctrl'], run: (selection) => void paste(selection)},
    {key: 'ArrowDown', run: (selection) => moveSelection(selection, 1)},
    {key: 'ArrowUp', run: (selection) => moveSelection(selection, -1)},
];

function hasExactModifiers(e: KeyboardEvent, modifiers: Modifier[] = []) {
    return (e.ctrlKey || e.metaKey) === modifiers.includes('ctrl') && e.shiftKey === modifiers.includes('shift');
}

/** Binds the shortcuts on `window`: web only, react-native has no key events. Undefined while the route has nothing to act on. */
export function useKeyboardActions(selection: MenuSelection | undefined) {
    useEffect(() => {
        if (!selection || Platform.OS !== 'web' || typeof window === 'undefined') return;

        const onKeyDown = (e: KeyboardEvent) => {
            const target = e.target as HTMLElement | null;
            if (target && EDITABLE_TAGS.has(target.tagName)) return;
            const action = KEYBOARD_ACTIONS.find((a) => a.key === e.key && hasExactModifiers(e, a.modifiers));
            if (!action) return;
            e.preventDefault();
            action.run(selection);
        };

        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [selection]);
}
