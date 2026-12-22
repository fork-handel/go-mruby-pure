/** An emoji as a 16:9 PNG, the shape of a space image (useSpaceActionsSetIcon's generateEmojiImage). */
export async function emojiToImage(emoji: string): Promise<Blob> {
    const canvas = document.createElement('canvas');
    canvas.width = 720;
    canvas.height = 405;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('canvas unsupported');
    context.font = '280px sans-serif';
    context.textBaseline = 'middle';
    context.textAlign = 'center';
    context.fillText(emoji, canvas.width / 2, canvas.height / 2);

    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
    if (!blob) throw new Error('failed to render icon');
    return blob;
}
