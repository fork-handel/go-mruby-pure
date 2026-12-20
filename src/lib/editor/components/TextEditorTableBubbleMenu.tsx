import {BubbleMenu} from '@tiptap/react/menus';
import type {Editor} from '@tiptap/core';

/**
 * React port of web-pkg/src/editor/components/TextEditorTableBubbleMenu.vue:
 * row/column/header operations while the caret is inside a table.
 */
const ACTIONS: [string, (editor: Editor) => void][] = [
    ['Row above', (e) => e.chain().focus().addRowBefore().run()],
    ['Row below', (e) => e.chain().focus().addRowAfter().run()],
    ['Delete row', (e) => e.chain().focus().deleteRow().run()],
    ['Column left', (e) => e.chain().focus().addColumnBefore().run()],
    ['Column right', (e) => e.chain().focus().addColumnAfter().run()],
    ['Delete column', (e) => e.chain().focus().deleteColumn().run()],
    ['Toggle header row', (e) => e.chain().focus().toggleHeaderRow().run()],
    ['Delete table', (e) => e.chain().focus().deleteTable().run()],
];

export default function TextEditorTableBubbleMenu({editor}: {editor: Editor}) {
    return (
        <BubbleMenu editor={editor} shouldShow={({editor: current}) => current.isEditable && current.isActive('table')}>
            <div className='flex flex-wrap items-center gap-1 border p-1'>
                {ACTIONS.map(([label, run]) => (
                    <button
                        key={label}
                        type='button'
                        aria-label={label}
                        onMouseDown={(event) => event.preventDefault()}
                        onClick={() => run(editor)}
                    >
                        {label}
                    </button>
                ))}
            </div>
        </BubbleMenu>
    );
}
