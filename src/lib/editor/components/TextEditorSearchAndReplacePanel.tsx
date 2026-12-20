import {useEffect, useRef, useState} from 'react';
import type {Editor} from '@tiptap/core';

/**
 * React port of web-pkg/src/editor/components/TextEditorSearchAndReplacePanel.vue.
 *
 * The terms are owned by the action that opens the panel, so they survive it
 * closing and reopening -- hence the value/onChange pairs rather than local
 * state. Everything else is `findAndReplace`'s own storage, read back off the
 * editor's transactions.
 */
export default function TextEditorSearchAndReplacePanel({
    editor,
    closeMenu,
    searchSearchTerm,
    onUpdateSearchTerm,
    searchReplaceTerm,
    onUpdateReplaceTerm,
    searchCaseSensitive,
    onUpdateCaseSensitive,
    searchWholeWord,
    onUpdateWholeWord,
}: {
    editor: Editor;
    closeMenu: () => void;
    searchSearchTerm: string;
    onUpdateSearchTerm: (value: string) => void;
    searchReplaceTerm: string;
    onUpdateReplaceTerm: (value: string) => void;
    searchCaseSensitive: boolean;
    onUpdateCaseSensitive: (value: boolean) => void;
    searchWholeWord: boolean;
    onUpdateWholeWord: (value: boolean) => void;
}) {
    const [count, setCount] = useState(0);
    const [position, setPosition] = useState(0);
    const input = useRef<HTMLInputElement>(null);

    useEffect(() => {
        const update = () => {
            const storage = editor.storage.findAndReplace as
                | {results?: unknown[]; currentIndex?: number | null}
                | undefined;
            const results = storage?.results ?? [];
            const index = storage?.currentIndex;
            setCount(results.length);
            setPosition(index === null || index === undefined || index < 0 ? 0 : index + 1);
        };

        // Re-apply the terms and search afresh each time the panel opens.
        editor.commands.setReplaceTerm(searchReplaceTerm);
        editor.commands.setCaseSensitive(searchCaseSensitive);
        editor.commands.setWholeWord(searchWholeWord);
        editor.commands.setSearchTerm(searchSearchTerm);

        editor.on('transaction', update);
        update();
        input.current?.focus();

        return () => {
            if (!editor.isDestroyed) {
                editor.commands.clearSearch();
                editor.off('transaction', update);
            }
        };
    }, [editor]);

    const term = (value: string) => {
        onUpdateSearchTerm(value);
        editor.commands.setSearchTerm(value);
    };

    const canReplace = count > 0 && searchSearchTerm.length > 0;

    return (
        <div className='flex min-w-[320px] flex-col gap-2 p-2'>
            <div className='flex items-center gap-2'>
                <input
                    ref={input}
                    className='flex-1 border px-2 py-1'
                    placeholder='Search'
                    aria-label='Search'
                    value={searchSearchTerm}
                    onChange={(event) => term(event.target.value)}
                />
                <span className='min-w-[56px] text-center'>
                    {position} / {count}
                </span>
                <button
                    type='button'
                    aria-label='Previous result'
                    disabled={!count}
                    onClick={() => editor.commands.goToPreviousResult()}
                >
                    ↑
                </button>
                <button
                    type='button'
                    aria-label='Next result'
                    disabled={!count}
                    onClick={() => editor.commands.goToNextResult()}
                >
                    ↓
                </button>
                <button
                    type='button'
                    aria-label='Close'
                    onClick={() => {
                        editor.commands.clearSearch();
                        closeMenu();
                    }}
                >
                    ✕
                </button>
            </div>

            <div className='flex items-center gap-2'>
                <input
                    className='flex-1 border px-2 py-1'
                    placeholder='Replace with'
                    aria-label='Replace with'
                    value={searchReplaceTerm}
                    onChange={(event) => {
                        onUpdateReplaceTerm(event.target.value);
                        editor.commands.setReplaceTerm(event.target.value);
                    }}
                />
                <button type='button' disabled={!canReplace} onClick={() => editor.commands.replace()}>
                    Replace
                </button>
                <button type='button' disabled={!canReplace} onClick={() => editor.commands.replaceAll()}>
                    All
                </button>
            </div>

            <div className='flex items-center gap-4'>
                <label className='flex items-center gap-1'>
                    <input
                        type='checkbox'
                        checked={searchCaseSensitive}
                        onChange={(event) => {
                            onUpdateCaseSensitive(event.target.checked);
                            editor.commands.setCaseSensitive(event.target.checked);
                        }}
                    />
                    Match case
                </label>
                <label className='flex items-center gap-1'>
                    <input
                        type='checkbox'
                        checked={searchWholeWord}
                        onChange={(event) => {
                            onUpdateWholeWord(event.target.checked);
                            editor.commands.setWholeWord(event.target.checked);
                        }}
                    />
                    Whole word
                </label>
            </div>
        </div>
    );
}
