import type {ContentType, TextEditorState} from '@plaatfm/preview-extension-text-editor/editor/types';
import type {ContentTypeStrategy} from '@plaatfm/preview-extension-text-editor/editor/strategies/types';
import {createStrategyHtml} from '@plaatfm/preview-extension-text-editor/editor/strategies/html';
import {createStrategyMarkdown} from '@plaatfm/preview-extension-text-editor/editor/strategies/markdown';
import {createStrategyPlainText} from '@plaatfm/preview-extension-text-editor/editor/strategies/plainText';
import {createStrategyTiptapJson} from '@plaatfm/preview-extension-text-editor/editor/strategies/tiptapJson';

export * from '@plaatfm/preview-extension-text-editor/editor/strategies/types';
export {createStrategyHtml, createStrategyMarkdown, createStrategyPlainText, createStrategyTiptapJson};

/**
 * web-pkg/src/editor/composables/useContentStrategy.ts, as a plain function.
 * Not a hook: the server URL is passed in, so callers may resolve a strategy
 * from render, useMemo or an async callback alike.
 */
export function resolveStrategy(
    contentType: ContentType,
    editorState: TextEditorState,
    serverUrl: string,
): ContentTypeStrategy {
    switch (contentType) {
        case 'plain-text':
            return createStrategyPlainText(editorState, serverUrl);
        case 'markdown':
            return createStrategyMarkdown(editorState, serverUrl);
        case 'html':
            return createStrategyHtml(editorState, serverUrl);
        case 'tiptap-json':
            return createStrategyTiptapJson(editorState, serverUrl);
        default:
            throw new Error(`Unknown content type: ${contentType}`);
    }
}
