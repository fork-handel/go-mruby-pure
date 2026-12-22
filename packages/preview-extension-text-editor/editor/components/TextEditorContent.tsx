import {EditorContent} from '@tiptap/react';
import {useEffect, useRef, useState} from 'react';
import type {Editor} from '@tiptap/core';
import type {TextEditorState} from '@plaatfm/preview-extension-text-editor/editor/types';

/**
 * React port of web-pkg/src/editor/components/TextEditorContent.vue: the
 * editor surface, the zoom factor it is scaled by, and the raw textarea that
 * replaces it in source mode.
 */
export default function TextEditorContent({
    editor,
    state,
    getContent,
    setContent,
}: {
    editor: Editor;
    state: TextEditorState;
    getContent: () => string;
    setContent: (value: string) => void;
}) {
    const sourceMode = state.sourceMode.value;
    const zoom = state.editorZoom.value / 100;
    const textarea = useRef<HTMLTextAreaElement>(null);
    const [source, setSource] = useState('');

    // Entering source mode shows what the document serializes to; leaving it
    // parses whatever was typed back in.
    useEffect(() => {
        if (!sourceMode) return;
        setSource(getContent());
        textarea.current?.focus();
        textarea.current?.setSelectionRange(0, 0);
        textarea.current?.scrollTo(0, 0);
    }, [sourceMode]);

    if (sourceMode) {
        return (
            <div className='flex size-full justify-center'>
                <textarea
                    ref={textarea}
                    className='size-full'
                    aria-label='Document source'
                    value={source}
                    onChange={(event) => setSource(event.target.value)}
                    onBlur={() => setContent(source)}
                />
            </div>
        );
    }

    return (
        <div className='' style={{'--text-editor-zoom-factor': zoom} as React.CSSProperties}>
            <EditorContent editor={editor} />
        </div>
    );
}
