import { useRef } from 'react';
import { Button, Frame } from '../wopi/Frame';
import type { Store } from '../wopi/session';
import type { Wopi } from '../wopi/session';

const MIME: Record<string, string> = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', gif: 'image/png', webp: 'image/webp' };

/** StoreImage: draws the file on a canvas, edits it there and puts the canvas back in the file's own format. */
export default function Image() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const wopi = useRef<Wopi>(null);
  const mime = useRef('image/png');

  const edit = (draw: (g: CanvasRenderingContext2D, src: HTMLCanvasElement, c: HTMLCanvasElement) => void, swap = false) => {
    const c = canvas.current;
    const g = c?.getContext('2d');
    if (!c || !g || !wopi.current?.writable) return;
    const copy = document.createElement('canvas');
    copy.width = c.width;
    copy.height = c.height;
    copy.getContext('2d')!.drawImage(c, 0, 0);
    if (swap) [c.width, c.height] = [copy.height, copy.width];
    g.save();
    draw(g, copy, c);
    g.restore();
    wopi.current.edited();
  };


  return (
    <Frame
      onStore={(store: Store) => {
        const ext = (store.fileName.split('.').pop() || 'png').toLowerCase();
        mime.current = MIME[ext] ?? 'image/png';
        const image = new window.Image();
        image.onload = () => {
          const c = canvas.current;
          if (!c) return;
          c.width = image.naturalWidth;
          c.height = image.naturalHeight;
          c.getContext('2d')!.drawImage(image, 0, 0);
        };
        image.src = `data:${mime.current};base64,${store.content}`;
      }}
      hooks={() => ({
        getContent: () => ({ content: canvas.current!.toDataURL(mime.current).split(',')[1], encoding: 'base64' as const }),
      })}
      buttons={(w) => {
        wopi.current = w;
        return w.writable ? (
          <>
            <Button
              onClick={() =>
                edit((g, src, c) => {
                  g.translate(c.width / 2, c.height / 2);
                  g.rotate(Math.PI / 2);
                  g.drawImage(src, -src.width / 2, -src.height / 2);
                }, true)
              }>
              Rotate
            </Button>
            <Button
              onClick={() =>
                edit((g, src, c) => {
                  g.translate(c.width, 0);
                  g.scale(-1, 1);
                  g.drawImage(src, 0, 0);
                })
              }>
              Flip
            </Button>
            <Button
              onClick={() =>
                edit((g, src, c) => {
                  g.drawImage(src, 0, 0);
                  const d = g.getImageData(0, 0, c.width, c.height);
                  for (let i = 0; i < d.data.length; i += 4) {
                    d.data[i] = 255 - d.data[i];
                    d.data[i + 1] = 255 - d.data[i + 1];
                    d.data[i + 2] = 255 - d.data[i + 2];
                  }
                  g.putImageData(d, 0, 0);
                })
              }>
              Invert
            </Button>
            {!w.store.info.hideSaveOption && <Button primary onClick={() => w.uiSave('toolbar')}>Save</Button>}
          </>
        ) : null;
      }}>
      <main style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'auto', padding: 12 }}>
        <canvas ref={canvas} style={{ maxWidth: '100%', maxHeight: '100%' }} />
      </main>
    </Frame>
  );
}
