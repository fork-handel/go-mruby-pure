import {Extension} from '@tiptap/core';
import {Collaboration} from '@tiptap/extension-collaboration';
import {Placeholder} from '@tiptap/extension-placeholder';
import {useEditor} from '@tiptap/react';
import {yCursorPlugin} from '@tiptap/y-tiptap';
import {useCallback, useEffect, useMemo, useRef} from 'react';
import type {Awareness} from 'y-protocols/awareness';
import type {Editor} from '@tiptap/core';
import type {Resource} from '@plaatfm/core/client/rest/webdav';
import {useServerUrl} from '@plaatfm/core/context/server';
import {ref} from '@plaatfm/preview-extension-text-editor/editor/reactive';
import {DEFAULT_YDOC_FRAGMENT} from '@plaatfm/preview-extension-text-editor/editor/types';
import type {TextEditorLinkPanelRequest, TextEditorOptions, TextEditorState} from '@plaatfm/preview-extension-text-editor/editor/types';
import type {EditorAction, EditorActionGroup} from '@plaatfm/preview-extension-text-editor/editor/useEditorActions';
import {Mentions} from '@plaatfm/preview-extension-text-editor/editor/extensions/mentions';
import {SlashCommands} from '@plaatfm/preview-extension-text-editor/editor/extensions/slashCommands';
import {stripColorFormattingFromPastedHtml} from '@plaatfm/preview-extension-text-editor/editor/helpers/paste';
import {resolveStrategy} from '@plaatfm/preview-extension-text-editor/editor/strategies';

/**
 * y-tiptap's cursor plugin as an extension.
 *
 * Upstream's note holds here unchanged: `@tiptap/extension-collaboration-caret`
 * imports `yCursorPlugin` from the upstream `y-prosemirror`, a different
 * module with a different `ySyncPluginKey` than the `@tiptap/y-tiptap` fork
 * `Collaboration` uses, and mixing them throws "Cannot read properties of
 * undefined (reading 'doc')" on first paint.
 */
function makeYjsCursorExtension(awareness: Awareness): Extension {
    return Extension.create({
        name: 'yjsCursor',
        addProseMirrorPlugins() {
            return [
                yCursorPlugin(awareness, {
                    cursorBuilder: (user: {name?: string; color?: string}) => {
                        const cursor = document.createElement('span');
                        cursor.classList.add('collaboration-cursor__caret');
                        cursor.setAttribute('style', `border-color: ${user.color ?? '#ffa500'}`);
                        const label = document.createElement('div');
                        label.classList.add('collaboration-cursor__label');
                        label.setAttribute('style', `background-color: ${user.color ?? '#ffa500'}`);
                        label.insertBefore(document.createTextNode(user.name ?? ''), null);
                        cursor.insertBefore(label, null);
                        return cursor;
                    },
                }),
            ];
        },
    });
}

export type TextEditorInstance = {
    state: TextEditorState;
    editor: Editor | null;
    actionGroups: () => EditorActionGroup[];
    getContent: () => string;
    setContent: (value: string) => void;
    isEmpty: boolean;
    isFocused: boolean;
    focus: () => void;
    blur: () => void;
};

/**
 * React port of web-pkg/src/editor/composables/useTextEditor.ts.
 *
 * The composable's shape survives; its lifecycle does not. Vue's
 * `onMounted`/`onBeforeUnmount` and `triggerRef` become effects, and
 * @tiptap/react's `useEditor` already re-renders on every transaction, which
 * is what `triggerRef` was emulating.
 */
export function useTextEditor(options: TextEditorOptions): TextEditorInstance {
    const state = useMemo<TextEditorState>(
        () => ({
            sourceMode: ref(false),
            linkPanel: ref<TextEditorLinkPanelRequest | null>(null),
            editorZoom: ref(100),
            currentResource: options.currentResource ?? ref<Resource | null>(null),
            driveId: options.driveId,
        }),
        [],
    );
    state.driveId = options.driveId;

    const readonly = options.readonly ?? false;
    const serverUrl = useServerUrl();
    const strategy = useMemo(
        () => resolveStrategy(options.contentType, state, serverUrl),
        [options.contentType, serverUrl],
    );
    const yjsFragment = options.ydocFragment ?? DEFAULT_YDOC_FRAGMENT;

    // Source mode swaps the ProseMirror view for a plain textarea, so the
    // action goes while a Yjs session is live. A Y.Doc is only attached when the
    // host has a collaboration session, so its presence is the check.
    const yjsActive = Boolean(options.ydoc);

    const actionGroups = useCallback((): EditorActionGroup[] => {
        const excluded = [...(options.excludeActions ?? []), ...(yjsActive ? ['source-mode'] : [])];
        const filter = (actions: EditorAction[]): EditorAction[] =>
            actions
                .filter((action) => !excluded.includes(action.id))
                .map((action) =>
                    action.childActions ? {...action, childActions: filter(action.childActions)} : action,
                );
        return strategy.editorActionGroups().map((group) => ({
            ...group,
            actions: filter(group.actions),
        }));
    }, [strategy, yjsActive, options.excludeActions]);

    const extensions = useMemo(() => {
        const list = strategy.extensions({yjs: Boolean(options.ydoc)});
        if (options.ydoc) {
            list.push(Collaboration.configure({document: options.ydoc, field: yjsFragment}) as Extension);
            // Only with awareness: in local mode there are no remote peers to draw.
            if (options.awareness) list.push(makeYjsCursorExtension(options.awareness));
        }
        if (options.slashCommands !== false) {
            const groups = actionGroups();
            if (groups.some((g) => g.actions.some((a) => a.showInSlashCommands !== false))) {
                list.push(SlashCommands.configure({getGroups: () => actionGroups()}) as Extension);
            }
        }
        if (options.mentions) list.push(Mentions.configure(options.mentions) as Extension);
        if (options.placeholder) {
            list.push(Placeholder.configure({placeholder: options.placeholder}) as Extension);
        }
        return list;
    }, [strategy, options.ydoc, options.awareness, options.mentions, options.placeholder]);

    // The accessible name makes the bare contenteditable a textbox, so it also
    // needs the role and aria-multiline for the label to be valid.
    const attributes: Record<string, string> = {};
    if (options.ariaLabel) {
        attributes.role = 'textbox';
        attributes['aria-multiline'] = 'true';
        attributes['aria-label'] = options.ariaLabel;
    }
    if (options.placeholder) {
        attributes['aria-placeholder'] = options.placeholder;
        attributes['aria-multiline'] = 'true';
    }

    // Debounced, so a keystroke does not serialize the whole document.
    const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

    const editor = useEditor(
        {
            extensions,
            // With Collaboration the Y.Doc is the source of truth; passing content
            // here would race the CRDT and duplicate state.
            content: options.ydoc ? '' : options.modelValue ? (strategy.deserialize(options.modelValue) as string) : '',
            editable: !readonly,
            editorProps: {
                attributes,
                transformPastedHTML: (html: string) => stripColorFormattingFromPastedHtml(html),
                handleDOMEvents: {
                    auxclick(view, event) {
                        const target = event.target;
                        if (!(target instanceof Element)) return false;
                        const anchor = target.closest('a');
                        if (!anchor || !view.dom.contains(anchor) || !view.editable) return false;
                        event.preventDefault();
                        return true;
                    },
                },
            },
            onUpdate({editor: current}) {
                if (!options.onUpdate) return;
                if (timer.current) clearTimeout(timer.current);
                timer.current = setTimeout(() => {
                    timer.current = null;
                    options.onUpdate!(strategy.serialize(current.state.doc));
                }, 250);
            },
        },
        [extensions, readonly],
    );

    // The editor is rebuilt when its extensions change -- which now happens
    // once the collaboration room arrives -- so these read the live instance
    // rather than the one their closure captured.
    const live = useRef<Editor | null>(null);
    live.current = editor ?? null;

    const setContent = useCallback(
        (value: string) => {
            const editor = live.current;
            if (!editor || editor.isDestroyed) return;
            const opts: Record<string, unknown> = {emitUpdate: false};
            if (strategy.editorContentType) opts.contentType = strategy.editorContentType();
            editor.commands.setContent(
                strategy.deserialize(value) as Parameters<typeof editor.commands.setContent>[0],
                opts,
            );
        },
        [editor, strategy],
    );

    // The content is fetched after the editor is created, so the first value to
    // arrive is applied whatever the focus state -- upstream can use the focus
    // guard alone because its editor is built once the file has loaded. After
    // that an external change only lands while nobody is typing, and never
    // while a Y.Doc owns the content.
    const seeded = useRef(false);
    useEffect(() => {
        if (!editor || editor.isDestroyed || options.ydoc || !options.modelValue) return;
        if (!seeded.current) {
            seeded.current = true;
            setContent(options.modelValue);
            return;
        }
        if (editor.isFocused) return;
        setContent(options.modelValue);
    }, [editor, options.modelValue]);

    useEffect(() => {
        editor?.setEditable(!readonly);
    }, [editor, readonly]);

    useEffect(() => {
        // Guarded like every other `.commands` here: tiptap nulls commandManager
        // in destroy() and the `commands` getter, unlike can() and chain(), does
        // not check it -- so a rebuild (the room arriving) throws here.
        if (editor && !editor.isDestroyed && !readonly) editor.commands.focus('start');
    }, [editor]);

    // A pending debounce must still land, or the last keystrokes before a close
    // are lost.
    useEffect(() => {
        return () => {
            if (!timer.current) return;
            clearTimeout(timer.current);
            timer.current = null;
            const current = live.current;
            if (options.onUpdate && current && !current.isDestroyed) {
                options.onUpdate(strategy.serialize(current.state.doc));
            }
        };
    }, [editor, strategy]);

    return {
        state,
        editor: editor ?? null,
        actionGroups,
        getContent: () => (live.current && !live.current.isDestroyed ? strategy.serialize(live.current.state.doc) : ''),
        setContent,
        isEmpty: editor?.isEmpty ?? true,
        isFocused: editor?.isFocused ?? false,
        focus: () => editor?.commands.focus('start'),
        blur: () => editor?.commands.blur(),
    };
}
