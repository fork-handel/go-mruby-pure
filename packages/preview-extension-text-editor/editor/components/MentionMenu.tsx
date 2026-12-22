import {forwardRef, useEffect, useImperativeHandle, useState} from 'react';
import type {SuggestionProps} from '@tiptap/suggestion';
import type {MentionItem} from '@plaatfm/preview-extension-text-editor/editor/types';

/** React port of web-pkg/src/editor/components/MentionMenu.vue. */
export type MentionMenuHandle = {
    onUpdate: (props: SuggestionProps<MentionItem>) => void;
    onKeyDown: (event: KeyboardEvent) => boolean;
};

const MentionMenu = forwardRef<MentionMenuHandle, SuggestionProps<MentionItem>>(function MentionMenu(props, ref) {
    const [selected, setSelected] = useState(0);

    useEffect(() => setSelected(0), [props.items]);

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
                props.command(props.items[selected]);
                return true;
            }
            return false;
        },
    }));

    const rect = props.clientRect?.();

    return (
        <div className='z-10001' style={{position: 'fixed', top: (rect?.bottom ?? 0) + 4, left: rect?.left ?? 0}}>
            {props.items.length ? (
                <ul>
                    {props.items.map((item, index) => (
                        <li key={item.id}>
                            <button
                                type='button'
                                className={`text-editor-mention-menu__item${index === selected ? '' : ''}`}
                                onClick={() => props.command(item)}
                            >
                                <span className=''>{item.label}</span>
                            </button>
                        </li>
                    ))}
                </ul>
            ) : (
                <div className=''>No matching people</div>
            )}
        </div>
    );
});

export default MentionMenu;
