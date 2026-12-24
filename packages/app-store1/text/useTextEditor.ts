import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { TextInput } from 'react-native';

import { decodeText, textContent, useWopi, type Store } from '../wopi';

type Selection = { start: number; end: number };

/** The text of the file as the editor holds it, and what the host may do to it (insert, copy out, focus). */
export function useTextEditor(store: Store) {
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  const selection = useRef<Selection>({ start: 0, end: 0 });
  const [text, setText] = useState(() => decodeText(store.content));

  // The handlers are read when the host asks, so they always see the text as it is now.
  const textRef = useRef(text);
  useEffect(() => {
    textRef.current = text;
  }, [text]);

  const { wopi, status, writable, ended } = useWopi(store, {
    getContent: () => textContent(textRef.current),
    focus: () => input.current?.focus(),
    insertText: (inserted) => {
      const { start, end } = selection.current;
      const value = textRef.current;
      setText(value.slice(0, start) + inserted + value.slice(end));
      wopi?.edited();
    },
    selectedText: () => textRef.current.slice(selection.current.start, selection.current.end),
  });

  const handleOnChangeText = (value: string) => {
    setText(value);
    wopi?.edited();
  };

  const handleOnSelectionChange = (start: number, end: number) => {
    selection.current = { start, end };
  };

  const handleOnSave = () => wopi?.uiSave('toolbar');

  return { input, text, wopi, status, writable, ended, handleOnChangeText, handleOnSelectionChange, handleOnSave };
}
