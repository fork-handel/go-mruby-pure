import {useState} from 'react';
import type {Editor} from '@tiptap/core';

const MAX_ROWS = 9;
const MAX_COLS = 9;

/** React port of web-pkg/src/editor/components/TextEditorTableSizeSelector.vue. */
export default function TextEditorTableSizeSelector({editor, closeMenu}: {editor: Editor; closeMenu: () => void}) {
    const [hovered, setHovered] = useState(-1);
    const rows = Math.floor(hovered / MAX_COLS) + 1;
    const cols = (hovered % MAX_COLS) + 1;

    const select = () => {
        if (hovered < 0) return;
        editor.chain().focus().insertTable({rows, cols, withHeaderRow: true}).run();
        closeMenu();
    };

    return (
        <div className='table-size-selector min-w-max'>
            <div
                className='grid'
                style={{gridTemplateColumns: `repeat(${MAX_COLS}, 16px)`, gap: '4px'}}
                onMouseLeave={() => setHovered(-1)}
            >
                {Array.from({length: MAX_ROWS * MAX_COLS}, (_, index) => {
                    const lit = hovered >= 0 && Math.floor(index / MAX_COLS) < rows && index % MAX_COLS < cols;
                    return (
                        <div
                            key={index}
                            role='button'
                            tabIndex={-1}
                            className={`h-4 w-4 cursor-pointer rounded border transition-colors ${lit ? '' : ''}`}
                            onMouseEnter={() => setHovered(index)}
                            onClick={select}
                        />
                    );
                })}
            </div>
            <div className='mt-3 min-h-[1.25rem] text-center'>{hovered >= 0 ? `${rows} × ${cols}` : ''}</div>
        </div>
    );
}
