import CodeBlockLowlight from '@tiptap/extension-code-block-lowlight';
import {ReactNodeViewRenderer} from '@tiptap/react';
import CodeBlockView from '@/lib/editor/components/CodeBlockView';
import {lowlight} from '@/lib/editor/extensions/lowlight';

/** web-pkg/src/editor/extensions/codeBlockLowlight.ts, with a React node view. */
export function createCodeBlockLowlight() {
    return CodeBlockLowlight.extend({
        addNodeView() {
            return ReactNodeViewRenderer(CodeBlockView);
        },
    }).configure({
        lowlight,
        enableTabIndentation: true,
    });
}
