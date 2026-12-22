/**
 * The web half (native gets `videoBytesUri.ts`): the clip becomes an object
 * URL. The response carries the still's type (image/jpeg), which the player
 * rejects, so the blob is retyped video/mp4 — mp4 demuxers read a live photo's
 * QuickTime container too.
 */
export function videoBytesUri(_id: string, bytes: ArrayBuffer) {
    return URL.createObjectURL(new Blob([bytes], {type: 'video/mp4'}));
}

export function revokeVideoBytesUri(uri: string) {
    URL.revokeObjectURL(uri);
}
