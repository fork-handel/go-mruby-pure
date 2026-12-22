import { useEffect, useRef } from 'react';

import { useWopi, type Store } from '../wopi';
import { applyTool, type Tool } from './edits';
import { mimeOf } from './mime';

/** The file drawn on a canvas, edited there and put back in the file's own format. */
export function useImageEditor(store: Store) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const mime = mimeOf(store.fileName);

  const { wopi, status, writable, ended } = useWopi(store, {
    getContent: () => ({ content: canvas.current!.toDataURL(mime).split(',')[1], encoding: 'base64' as const }),
  });

  useEffect(() => {
    const image = new window.Image();
    image.onload = () => {
      const target = canvas.current;
      if (!target) return;
      target.width = image.naturalWidth;
      target.height = image.naturalHeight;
      target.getContext('2d')?.drawImage(image, 0, 0);
    };
    image.src = `data:${mime};base64,${store.content}`;
  }, [store, mime]);

  const handleOnTool = (tool: Tool) => {
    if (!canvas.current || !writable) return;
    applyTool(canvas.current, tool);
    wopi?.edited();
  };

  const handleOnSave = () => wopi?.uiSave('toolbar');

  return { canvas, wopi, status, writable, ended, handleOnTool, handleOnSave };
}
