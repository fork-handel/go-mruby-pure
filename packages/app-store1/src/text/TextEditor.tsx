import { TextInput } from 'react-native';

import { Frame, type Store } from '../wopi';
import { useCopyGuard } from './useCopyGuard';
import { useTextEditor } from './useTextEditor';

interface TextEditorProps {
  store: Store;
}

/** StoreText: a plain-text editor over the WOPI client. */
export function TextEditor({ store }: TextEditorProps) {
  const { input, text, writable, ended, handleOnChangeText, handleOnSelectionChange } =
    useTextEditor(store);
  const { disableCopy } = store.info;

  useCopyGuard(input, disableCopy);

  return (
    <Frame ended={ended}>
      <TextInput
        ref={input}
        multiline
        aria-label='Content'
        value={text}
        editable={writable}
        onChangeText={handleOnChangeText}
        onSelectionChange={(e) => handleOnSelectionChange(e.nativeEvent.selection.start, e.nativeEvent.selection.end)}
        className='flex-1 resize-none bg-view-bg-color p-3 font-mono text-view-fg-color outline-0'
      />
    </Frame>
  );
}
