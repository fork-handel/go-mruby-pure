import {forwardRef, useEffect, useImperativeHandle, useMemo, useState} from 'react';
import type {SuggestionProps} from '@tiptap/suggestion';
import type {FlatSlashCommandItem} from '@plaatfm/preview-extension-text-editor/editor/extensions/slashCommands';

/**
 * React port of web-pkg/src/editor/components/SlashCommandMenu.vue.
 *
 * `ReactRenderer` puts whatever the component exposes through its ref on
 * `renderer.ref`, which is where the extension reaches for `onKeyDown` --
 * Vue's `defineExpose` in React terms.
 */
export type SlashCommandMenuHandle = {
    onUpdate: (props: SuggestionProps<FlatSlashCommandItem>) => void;
    onKeyDown: (event: KeyboardEvent) => boolean;
};

const SlashCommandMenu = forwardRef<SlashCommandMenuHandle, SuggestionProps<FlatSlashCommandItem>>(
    function SlashCommandMenu(props, ref) {
        const [selected, setSelected] = useState(0);

        useEffect(() => setSelected(0), [props.items]);

        const groups = useMemo(() => {
            const out: {id: string; title: string; entries: {item: FlatSlashCommandItem; index: number}[]}[] = [];
            props.items.forEach((item, index) => {
                const last = out[out.length - 1];
                if (last && last.id === item.groupId) last.entries.push({item, index});
                else out.push({id: item.groupId, title: item.groupTitle, entries: [{item, index}]});
            });
            return out;
        }, [props.items]);

        const run = (item: FlatSlashCommandItem) => props.command(item);

        useImperativeHandle(ref, () => ({
            onUpdate: () => setSelected(0),
            onKeyDown: (event: KeyboardEvent) => {
                const count = props.items.length;
                if (!count) return false;
                if (event.key === 'ArrowDown') {
                    setSelected((value) => (value + 1) % count);
                    return true;
                }
                if (event.key === 'ArrowUp') {
                    setSelected((value) => (value - 1 + count) % count);
                    return true;
                }
                if (event.key === 'Enter') {
                    run(props.items[selected]);
                    return true;
                }
                return false;
            },
        }));

        // Positioned against the caret, which the suggestion plugin reports.
        const rect = props.clientRect?.();

        return (
            <div
                className='z-10001'
                style={{
                    position: 'fixed',
                    top: (rect?.bottom ?? 0) + 4,
                    left: rect?.left ?? 0,
                }}
            >
                {groups.length ? (
                    groups.map((group) => (
                        <div key={group.id} className=''>
                            <div className=''>{group.title}</div>
                            <ul>
                                {group.entries.map(({item, index}) => (
                                    <li key={`slash-command-item-${item.id}`}>
                                        <button
                                            type='button'
                                            className={`text-editor-slash-menu__item${index === selected ? '' : ''}`}
                                            onClick={() => run(item)}
                                        >
                                            <span className=''>
                                                <span className=''>{item.title}</span>
                                                {item.description ? <span className=''>{item.description}</span> : null}
                                            </span>
                                        </button>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    ))
                ) : (
                    <div className=''>No results</div>
                )}
            </div>
        );
    },
);

export default SlashCommandMenu;
