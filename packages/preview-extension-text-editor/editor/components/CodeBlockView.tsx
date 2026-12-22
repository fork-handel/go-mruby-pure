import {NodeViewContent, NodeViewWrapper, type NodeViewProps} from '@tiptap/react';
import {useId, useMemo} from 'react';

/**
 * React port of web-pkg/src/editor/components/CodeBlockComponent.vue: the
 * code block's language picker, pinned to its top-right corner.
 */
export default function CodeBlockView({node, extension, editor, updateAttributes}: NodeViewProps) {
    const hintId = useId();
    const readOnly = editor.isEditable === false;

    const options = useMemo(
        () => [
            {label: 'auto', value: ''},
            ...(extension.options.lowlight.listLanguages() as string[]).map((language) => ({
                label: language,
                value: language,
            })),
        ],
        [extension.options.lowlight],
    );

    return (
        <NodeViewWrapper className='code-block'>
            <div className='' contentEditable={false}>
                <select
                    className=''
                    aria-label='Code language'
                    disabled={readOnly}
                    value={(node.attrs.language as string | null) ?? ''}
                    onChange={(event) =>
                        updateAttributes({language: event.target.value === '' ? null : event.target.value})
                    }
                >
                    {options.map((option) => (
                        <option key={option.label} value={option.value}>
                            {option.label}
                        </option>
                    ))}
                </select>
            </div>
            <span id={hintId} className='sr-only'>
                Press Shift+Enter or press Enter three times in a row to exit the code block.
            </span>
            <pre role='textbox' aria-describedby={hintId} aria-multiline='true'>
                <code>
                    <NodeViewContent />
                </code>
            </pre>
        </NodeViewWrapper>
    );
}
