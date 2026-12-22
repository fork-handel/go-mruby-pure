const MIME: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  gif: 'image/png',
  webp: 'image/webp',
};

/** The type the canvas is put back in: the file's own, a png when it is not one it can write. */
export function mimeOf(fileName: string) {
  const extension = (fileName.split('.').pop() || 'png').toLowerCase();
  return MIME[extension] ?? 'image/png';
}
