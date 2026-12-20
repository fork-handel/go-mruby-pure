import {Directory, File, Paths} from 'expo-file-system';

/**
 * The native half (web gets `videoBytesUri.web.ts`): expo-video plays off
 * disk, so the clip goes to the cache directory. Nothing to revoke — the next
 * play overwrites it and the OS reclaims the cache.
 */
export function videoBytesUri(id: string, bytes: ArrayBuffer) {
    const dir = new Directory(Paths.cache, 'motion-photos');
    dir.create({idempotent: true, intermediates: true});
    const file = new File(dir, `${id}.mp4`);
    file.create({overwrite: true});
    file.write(new Uint8Array(bytes));
    return file.uri;
}

export function revokeVideoBytesUri(_uri: string) {}
