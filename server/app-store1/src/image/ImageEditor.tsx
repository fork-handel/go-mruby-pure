import { View } from 'react-native';

import { ActionButton, Frame, type Store } from '../wopi';
import { TOOLS } from './edits';
import { useImageEditor } from './useImageEditor';

interface ImageEditorProps {
  store: Store;
}

const canvasStyle = { maxWidth: '100%', maxHeight: '100%' } as const;

/** StoreImage: draws the file on a canvas, edits it there and puts the canvas back in the file's own format. */
export function ImageEditor({ store }: ImageEditorProps) {
  const { canvas, wopi, status, writable, ended, handleOnTool, handleOnSave } = useImageEditor(store);

  const renderActions = () => {
    if (!writable) return null;
    return (
      <>
        {TOOLS.map((tool) => (
          <ActionButton key={tool.label} label={tool.label} onPress={() => handleOnTool(tool)} />
        ))}
        {!store.info.hideSaveOption && <ActionButton primary label='Save' onPress={handleOnSave} />}
      </>
    );
  };

  return (
    <Frame store={store} wopi={wopi} status={status} ended={ended} actions={renderActions()}>
      <View className='flex-1 items-center justify-center overflow-hidden bg-view-bg-color p-3'>
        <canvas ref={canvas} style={canvasStyle} />
      </View>
    </Frame>
  );
}
