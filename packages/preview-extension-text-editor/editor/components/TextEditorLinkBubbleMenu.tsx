import {BubbleMenu} from '@tiptap/react/menus';
import type {Editor} from '@tiptap/core';
import {findLinkRange, requestLinkPanel} from '@plaatfm/preview-extension-text-editor/editor/helpers/link';
import type {TextEditorState} from '@plaatfm/preview-extension-text-editor/editor/types';

/**
 * React port of web-pkg/src/editor/components/TextEditorLinkBubbleMenu.vue:
 * the bar that appears over a link, offering open / edit / remove.
 */
export default function TextEditorLinkBubbleMenu({editor, state}: {editor: Editor; state: TextEditorState}) {
    const href = (editor.getAttributes('link').href as string | undefined) ?? '';

    return (
        <BubbleMenu editor={editor} shouldShow={({editor: current}) => current.isEditable && current.isActive('link')}>
            <div className='flex items-center gap-1 border p-1'>
                <a className='max-w-[240px] truncate px-2' href={href} target='_blank' rel='noreferrer noopener'>
                    {href}
                </a>
                <button
                    type='button'
                    aria-label='Edit link'
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => requestLinkPanel(editor, state, {linkRange: findLinkRange(editor)})}
                >
                    Edit
                </button>
                <button
                    type='button'
                    aria-label='Remove link'
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => editor.chain().focus().unsetLink().run()}
                >
                    Remove
                </button>
            </div>
        </BubbleMenu>
    );
}
