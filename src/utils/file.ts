import {File} from 'expo-file-system';

const pathWithPrefix = (prefix: string, path: string) => {
    const p = path.startsWith(prefix) ? '' : prefix;
    return `${p}${path}`;
};

export function deleteFile(path: string): void {
    try {
        (new File(pathWithPrefix('file://', path)) as File & {delete(): void}).delete();
    } catch {
        // file may not exist
    }
}
