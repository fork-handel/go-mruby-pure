import { View } from 'react-native';

import { Frame, type Store } from '../wopi';
import { useImageEditor } from './useImageEditor';

interface ImageEditorProps {
  store: Store;
}

const canvasStyle = { maxWidth: '100%', maxHeight: '100%' } as const;

/** StoreImage: draws the file on a canvas, edits it there and puts the canvas back in the file's own format. */
export function ImageEditor({ store }: ImageEditorProps) {
  const { canvas, ended } = useImageEditor(store);

  return (
    <Frame ended={ended}>
      <View className='flex-1 items-center justify-center overflow-hidden bg-view-bg-color p-3'>
        <canvas ref={canvas} style={canvasStyle} />
      </View>
    </Frame>
  );
}
