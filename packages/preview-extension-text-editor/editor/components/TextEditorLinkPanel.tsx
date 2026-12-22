import {useEffect, useRef, useState} from 'react';
import type {Editor} from '@tiptap/core';
import {normalizeLinkUrl} from '@plaatfm/preview-extension-text-editor/editor/extensions/link';
import type {TextEditorLinkPanelRequest, TextEditorState} from '@plaatfm/preview-extension-text-editor/editor/types';

/**
 * React port of web-pkg/src/editor/components/TextEditorLinkPanel.vue: the
 * url/text form that `requestLinkPanel` opens over the selection.
 */
export default function TextEditorLinkPanel({
    editor,
    state,
    onClose,
}: {
    editor: Editor;
    state: TextEditorState;
    onClose: () => void;
}) {
    const request = state.linkPanel.value as TextEditorLinkPanelRequest | null;
    const [url, setUrl] = useState(request?.href ?? '');
    const [text, setText] = useState(request?.text ?? '');
    const input = useRef<HTMLInputElement>(null);

    useEffect(() => {
        setUrl(request?.href ?? '');
        setText(request?.text ?? '');
        input.current?.focus();
    }, [request]);

    if (!request) return null;

    // Anchored to the selection the request was made against.
    const start = editor.view.coordsAtPos(request.range.from);
    const end = editor.view.coordsAtPos(request.range.to);

    const apply = () => {
        const href = normalizeLinkUrl(url);
        if (!href) {
            remove();
            return;
        }
        const display = text || href;
        const changed = request.range.from === request.range.to || display !== request.text;
        const chain = editor.chain().focus().setTextSelection(request.range);
        if (changed) {
            chain.insertContentAt(request.range, display).setTextSelection({
                from: request.range.from,
                to: request.range.from + display.length,
            });
        }
        chain.setLink({href}).run();
        close();
    };

    const remove = () => {
        editor.chain().focus().setTextSelection(request.range).unsetLink().run();
        close();
    };

    const close = () => {
        state.linkPanel.value = null;
        onClose();
    };

    return (
        <div
            className='absolute z-50 flex min-w-[320px] flex-col gap-2 border p-2'
            style={{top: Math.max(start.bottom, end.bottom) + 4, left: Math.min(start.left, end.left)}}
        >
            <label className='flex flex-col gap-1'>
                URL
                <input
                    ref={input}
                    className='border px-2 py-1'
                    value={url}
                    onChange={(event) => setUrl(event.target.value)}
                    onKeyDown={(event) => {
                        if (event.key === 'Enter') apply();
                        if (event.key === 'Escape') close();
                    }}
                />
            </label>
            <label className='flex flex-col gap-1'>
                Text
                <input
                    className='border px-2 py-1'
                    value={text}
                    onChange={(event) => setText(event.target.value)}
                    onKeyDown={(event) => {
                        if (event.key === 'Enter') apply();
                        if (event.key === 'Escape') close();
                    }}
                />
            </label>
            <div className='flex justify-end gap-2'>
                <button type='button' onClick={remove}>
                    Remove
                </button>
                <button type='button' onClick={close}>
                    Cancel
                </button>
                <button type='button' onClick={apply}>
                    Apply
                </button>
            </div>
        </div>
    );
}
