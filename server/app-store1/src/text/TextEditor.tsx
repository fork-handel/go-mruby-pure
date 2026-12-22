import { TextInput } from 'react-native';

import { ActionButton, Frame, type Store } from '../wopi';
import { useCopyGuard } from './useCopyGuard';
import { useTextEditor } from './useTextEditor';

interface TextEditorProps {
  store: Store;
}

/** StoreText: a plain-text editor over the WOPI client. */
export function TextEditor({ store }: TextEditorProps) {
  const { input, text, wopi, status, writable, ended, handleOnChangeText, handleOnSelectionChange, handleOnSave } =
    useTextEditor(store);
  const { hideSaveOption, disableCopy } = store.info;

  useCopyGuard(input, disableCopy);

  const renderActions = () =>
    writable && !hideSaveOption ? <ActionButton primary label='Save' onPress={handleOnSave} /> : null;

  return (
    <Frame store={store} wopi={wopi} status={status} ended={ended} actions={renderActions()}>
      <TextInput
        ref={input}
        multiline
        value={text}
        editable={writable}
        onChangeText={handleOnChangeText}
        onSelectionChange={(e) => handleOnSelectionChange(e.nativeEvent.selection.start, e.nativeEvent.selection.end)}
        className='flex-1 resize-none bg-view-bg-color p-3 font-mono text-view-fg-color outline-0'
      />
    </Frame>
  );
}
