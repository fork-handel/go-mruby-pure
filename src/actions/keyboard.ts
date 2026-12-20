import {useEffect} from 'react';
import {Platform} from 'react-native';
import {FILE_ACTIONS} from '@/actions/files';
import type {ActionContext} from '@/actions/types';
import {clearSelection, getActiveSelection, replaceSelection} from '@/store/selection_store';
import {copyToClipboard, cutToClipboard} from '@/store/clipboard_store';

/**
 * Desktop keyboard shortcuts, ported from
 * web-app-files/src/composables/keyboardActions/{useKeyboardFileActions,
 * useKeyboardFileNavigation,useKeyboardFileSpaceActions}.ts.
 *
 * ponytail: only the shortcuts the checklist names — select all, deselect,
 * delete, copy/cut/paste, arrow navigation. Web's shift-range multi-select
 * and tile-grid geometry (querying the DOM for row positions) have no
 * equivalent need here, since this app's ActionContext already carries an
 * ordered resource list; add range-select if it's actually requested.
 */
export type KeyboardAction = {
    key: string;
    modifiers?: ('ctrl' | 'shift')[];
    run: (ctx: ActionContext) => void;
};

function moveSelection(ctx: ActionContext, step: number) {
    const list = ctx.resources;
    if (!list.length) return;
    const {owner, resources} = getActiveSelection();
    const lastId = resources.at(-1)?.id;
    const index = list.findIndex((r) => r.id === lastId);
    const next = index === -1 ? 0 : Math.min(Math.max(index + step, 0), list.length - 1);
    replaceSelection(owner, [list[next]]);
}

export const KEYBOARD_ACTIONS: KeyboardAction[] = [
    // useKeyboardFileNavigation.ts's handleSelectAllAction.
    {key: 'a', modifiers: ['ctrl'], run: (ctx) => replaceSelection(getActiveSelection().owner, ctx.resources)},
    // useKeyboardFileNavigation.ts's Esc binding.
    {key: 'Escape', run: () => clearSelection(getActiveSelection().owner)},
    // Delete key: reuses the `delete-file` FileAction from actions/files.ts.
    {
        key: 'Delete',
        run: (ctx) => {
            const del = FILE_ACTIONS.find((a) => a.id === 'delete-file');
            const resources = getActiveSelection().resources;
            const runCtx = {...ctx, resources};
            if (del && resources.length && del.isEnabled(runCtx)) void del.run(runCtx);
        },
    },
    // useKeyboardFileSpaceActions.ts's Ctrl+C / Ctrl+X.
    {
        key: 'c',
        modifiers: ['ctrl'],
        run: (ctx) => {
            const resources = getActiveSelection().resources;
            if (resources.length) copyToClipboard(ctx.driveId, resources);
        },
    },
    {
        key: 'x',
        modifiers: ['ctrl'],
        run: (ctx) => {
            const resources = getActiveSelection().resources;
            if (resources.length) cutToClipboard(ctx.driveId, resources);
        },
    },
    // Ctrl+V: reuses the "paste" FileAction from actions/files.ts.
    {
        key: 'v',
        modifiers: ['ctrl'],
        run: (ctx) => {
            const paste = FILE_ACTIONS.find((a) => a.id === 'paste');
            if (paste && paste.isEnabled(ctx)) void paste.run(ctx);
        },
    },
    // useKeyboardFileNavigation.ts's table-view Up/Down (the tile-grid variant
    // with its row-width math is dropped, see the module comment above).
    {key: 'ArrowDown', run: (ctx) => moveSelection(ctx, 1)},
    {key: 'ArrowUp', run: (ctx) => moveSelection(ctx, -1)},
];

function hasExactModifiers(e: KeyboardEvent, mods: ('ctrl' | 'shift')[] = []) {
    const wantCtrl = mods.includes('ctrl');
    const wantShift = mods.includes('shift');
    return (e.ctrlKey || e.metaKey) === wantCtrl && e.shiftKey === wantShift;
}

const EDITABLE_TAGS = new Set(['INPUT', 'TEXTAREA']);

/**
 * Binds KEYBOARD_ACTIONS on `window` — web only, react-native has no key
 * events. `ctx` is undefined while the host route has nothing to act
 * against yet (e.g. the drive is still loading), same as
 * useSideBarPanels()'s optional `ctx` — the hook still runs on every render
 * (rules of hooks), it just has nothing to bind until `ctx` is set.
 */
export function useKeyboardActions(ctx: ActionContext | undefined) {
    useEffect(() => {
        if (!ctx || Platform.OS !== 'web' || typeof window === 'undefined') return;

        function onKeyDown(e: KeyboardEvent) {
            const target = e.target as HTMLElement | null;
            if (target && EDITABLE_TAGS.has(target.tagName)) return;

            const action = KEYBOARD_ACTIONS.find((a) => a.key === e.key && hasExactModifiers(e, a.modifiers));
            if (!action) return;
            e.preventDefault();
            action.run(ctx!);
        }

        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [ctx]);
}
