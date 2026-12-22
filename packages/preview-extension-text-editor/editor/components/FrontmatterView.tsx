import {NodeViewContent, NodeViewWrapper} from '@tiptap/react';
import {useId} from 'react';

/** React port of web-pkg/src/editor/components/FrontmatterComponent.vue. */
export default function FrontmatterView() {
    const hintId = useId();

    return (
        <NodeViewWrapper className=''>
            <span className='' contentEditable={false}>
                Frontmatter
            </span>
            <span id={hintId} className='sr-only'>
                Press Shift+Enter or press Enter three times in a row to exit the frontmatter block.
            </span>
            <pre className='' role='textbox' aria-describedby={hintId} aria-multiline='true'>
                <NodeViewContent />
            </pre>
        </NodeViewWrapper>
    );
}
