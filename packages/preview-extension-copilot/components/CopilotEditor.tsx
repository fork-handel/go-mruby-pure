import {forwardRef, useEffect, useImperativeHandle, useMemo, useState} from 'react';
import GtkScrolledWindow from '@plaatfm/ui/GtkScrolledWindow';
import GtkEntry from '@plaatfm/ui/GtkEntry';
import A2uiPreview from '@plaatfm/preview-extension-copilot/components/A2uiPreview';
import {
    componentsMissingKey,
    emptyA2ui,
    isMessageList,
    type A2uiMessage,
} from '@plaatfm/preview-extension-copilot/components/a2ui';
import GtkBox from '@plaatfm/ui/GtkBox';
import GtkLabel from '@plaatfm/ui/GtkLabel';
import GtkButton from '@plaatfm/ui/GtkButton';

export type CopilotEditorHandle = {save: () => Promise<void>; getContent: () => string};

type Pane = 'preview' | 'source';

const CopilotEditor = forwardRef<
    CopilotEditorHandle,
    {
        initialContent: string;
        isReadOnly?: boolean;
        onSave: (content: string) => Promise<void>;
        onDirtyChange?: (dirty: boolean) => void;
    }
>(function CopilotEditor({initialContent, isReadOnly = false, onSave, onDirtyChange}, ref) {
    const [content, setContent] = useState(initialContent || (isReadOnly ? initialContent : emptyA2ui));
    const [pane, setPane] = useState<Pane>('preview');
    const [saving, setSaving] = useState(false);

    const dirty = content !== initialContent;

    useEffect(() => onDirtyChange?.(dirty), [dirty, onDirtyChange]);

    async function save() {
        if (!dirty || saving) return;
        setSaving(true);
        try {
            await onSave(content);
        } finally {
            setSaving(false);
        }
    }

    useImperativeHandle(ref, () => ({save, getContent: () => content}));

    const parsed = useMemo<{messages: A2uiMessage[] | null; problem: string | null}>(() => {
        const text = content.trim();
        if (!text) return {messages: [], problem: null};
        try {
            const value = JSON.parse(text);
            if (!isMessageList(value)) {
                return {messages: null, problem: 'Expected a list of A2UI messages.'};
            }
            const broken = componentsMissingKey(value);
            if (broken.length) {
                return {messages: value, problem: `These components have no "component" property: ${broken.join(',')}`};
            }
            return {messages: value, problem: null};
        } catch (e) {
            return {messages: null, problem: e instanceof Error ? e.message : 'Invalid JSON.'};
        }
    }, [content]);

    return (
        <GtkBox className='size-full'>
            <GtkBox className='flex-row items-center gap-2 border-b px-3 py-2'>
                <GtkButton
                    onPress={() => setPane('preview')}
                    className={`rounded-full px-3 py-1.5 ${pane === 'preview' ? '' : 'border'}`}
                >
                    <GtkLabel className={pane === 'preview' ? '' : ''}>Preview</GtkLabel>
                </GtkButton>
                <GtkButton
                    onPress={() => setPane('source')}
                    className={`rounded-full px-3 py-1.5 ${pane === 'source' ? '' : 'border'}`}
                >
                    <GtkLabel className={pane === 'source' ? '' : ''}>Source</GtkLabel>
                </GtkButton>
                {parsed.problem ? <GtkLabel className='flex-1'>{parsed.problem}</GtkLabel> : null}
                {!isReadOnly ? (
                    <GtkButton
                        accessibilityRole='button'
                        accessibilityLabel='Save'
                        disabled={!dirty || saving}
                        onPress={save}
                        className={`rounded-full px-3 py-1.5 ${dirty && !saving ? '' : ''}`}
                    >
                        <GtkLabel className={dirty && !saving ? '' : ''}>{saving ? 'Saving…' : 'Save'}</GtkLabel>
                    </GtkButton>
                ) : null}
            </GtkBox>

            <GtkScrolledWindow className='flex-1'>
                {pane === 'preview' && parsed.messages ? (
                    <A2uiPreview messages={parsed.messages} />
                ) : (
                    <GtkEntry
                        value={content}
                        onChangeText={setContent}
                        editable={!isReadOnly}
                        multiline
                        textAlignVertical='top'
                        autoCapitalize='none'
                        autoCorrect={false}
                        spellCheck={false}
                        className='min-h-full p-3'
                    />
                )}
            </GtkScrolledWindow>
        </GtkBox>
    );
});

export default CopilotEditor;
