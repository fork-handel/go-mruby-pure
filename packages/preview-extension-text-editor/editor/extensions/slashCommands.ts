import {Extension as TipTapExtension, Editor} from '@tiptap/core';
import Suggestion, {SuggestionProps, SuggestionKeyDownProps, SuggestionPluginKey} from '@tiptap/suggestion';
import {ReactRenderer} from '@tiptap/react';
import SlashCommandMenu from '@plaatfm/preview-extension-text-editor/editor/components/SlashCommandMenu';
import type {EditorAction, EditorActionGroup} from '@plaatfm/preview-extension-text-editor/editor/useEditorActions';

export type FlatSlashCommandItem = EditorAction & {
    groupId: string;
    groupTitle: string;
};

export interface SlashCommandsOptions {
    getGroups: () => EditorActionGroup[];
}

export interface SlashCommandMenuHandle {
    onUpdate: (props: SuggestionProps<FlatSlashCommandItem>) => void;
    onKeyDown: (event: KeyboardEvent) => boolean;
}

export function filterSlashCommandItems(
    groups: EditorActionGroup[],
    query: string,
    editor: Editor,
): FlatSlashCommandItem[] {
    const normalized = query.trim().toLowerCase();
    const flat: FlatSlashCommandItem[] = [];

    for (const group of groups) {
        for (const item of group.actions) {
            if (item.showInSlashCommands === false || (item.isEnabled && !item.isEnabled(editor))) {
                continue;
            }
            if (!normalized) {
                flat.push({...item, groupId: group.id, groupTitle: group.title});
                continue;
            }
            const haystack = [item.title, item.description ?? '', ...(item.keywords ?? [])].join('').toLowerCase();
            if (haystack.includes(normalized)) {
                flat.push({...item, groupId: group.id, groupTitle: group.title});
            }
        }
    }
    return flat;
}

export const SlashCommands = TipTapExtension.create<SlashCommandsOptions>({
    name: 'slashCommands',

    addOptions() {
        return {
            getGroups: () => [],
        };
    },

    addProseMirrorPlugins() {
        return [
            Suggestion<FlatSlashCommandItem>({
                editor: this.editor,
                char: '/',
                startOfLine: false,
                shouldShow: ({editor, transaction}) =>
                    transaction.docChanged ||
                    transaction.selectionSet ||
                    SuggestionPluginKey.getState(editor.state)?.active === true,
                shouldResetDismissed: ({transaction}) => transaction.selectionSet,
                decorationTag: 'span',
                decorationClass: '',
                decorationContent: 'Filter...',
                decorationEmptyClass: '',
                items: ({query, editor}) => {
                    return filterSlashCommandItems(this.options.getGroups(), query, editor);
                },
                command: ({editor, range, props}) => {
                    props.slashCommandAction({editor, range});
                },
                render: () => {
                    let renderer: ReactRenderer | null = null;

                    const getHandle = (): SlashCommandMenuHandle | null =>
                        (renderer?.ref as SlashCommandMenuHandle | undefined) ?? null;

                    return {
                        onStart: (props) => {
                            renderer = new ReactRenderer(SlashCommandMenu, {
                                props,
                                editor: props.editor,
                            });
                            if (renderer.element) {
                                document.body.appendChild(renderer.element);
                            }
                        },
                        onUpdate: (props) => {
                            renderer?.updateProps(props);
                            getHandle()?.onUpdate(props);
                        },
                        onKeyDown: (props: SuggestionKeyDownProps) => {
                            return getHandle()?.onKeyDown(props.event) ?? false;
                        },
                        onExit: () => {
                            renderer?.element?.remove();
                            renderer?.destroy();
                            renderer = null;
                        },
                    };
                },
            }),
        ];
    },
});
