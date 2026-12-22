/** An edit draws `source`, the canvas as it was, onto the canvas. */
export type Edit = (g: CanvasRenderingContext2D, source: HTMLCanvasElement, canvas: HTMLCanvasElement) => void;

export type Tool = { label: string; edit: Edit; swapsSides?: boolean };

const rotate: Edit = (g, source, canvas) => {
  g.translate(canvas.width / 2, canvas.height / 2);
  g.rotate(Math.PI / 2);
  g.drawImage(source, -source.width / 2, -source.height / 2);
};

const flip: Edit = (g, source, canvas) => {
  g.translate(canvas.width, 0);
  g.scale(-1, 1);
  g.drawImage(source, 0, 0);
};

const invert: Edit = (g, source, canvas) => {
  g.drawImage(source, 0, 0);
  const pixels = g.getImageData(0, 0, canvas.width, canvas.height);
  for (let i = 0; i < pixels.data.length; i += 4) {
    pixels.data[i] = 255 - pixels.data[i];
    pixels.data[i + 1] = 255 - pixels.data[i + 1];
    pixels.data[i + 2] = 255 - pixels.data[i + 2];
  }
  g.putImageData(pixels, 0, 0);
};

export const TOOLS: Tool[] = [
  { label: 'Rotate', edit: rotate, swapsSides: true },
  { label: 'Flip', edit: flip },
  { label: 'Invert', edit: invert },
];

/** The canvas drawn onto `canvas` by `tool`; the canvas is copied first, a rotation also swaps its sides. */
export function applyTool(canvas: HTMLCanvasElement, { edit, swapsSides }: Tool) {
  const g = canvas.getContext('2d');
  if (!g) return;
  const copy = document.createElement('canvas');
  copy.width = canvas.width;
  copy.height = canvas.height;
  copy.getContext('2d')?.drawImage(canvas, 0, 0);
  if (swapsSides) [canvas.width, canvas.height] = [copy.height, copy.width];
  g.save();
  edit(g, copy, canvas);
  g.restore();
}
