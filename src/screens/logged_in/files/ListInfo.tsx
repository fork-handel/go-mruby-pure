import {useActiveSelection} from '@/hooks/selection';
import type {Resource} from '@plaatfm/core/client/rest/webdav';
import {formatSize} from '@/screens/logged_in/files/ResourceSize';
import GtkBox from '@plaatfm/ui/GtkBox';
import GtkLabel from '@plaatfm/ui/GtkLabel';

/**
 * ListInfo.vue's footer text, driven by useResourceContents.ts. That composable
 * also counts hidden files/folders and, on the "shared via link" location,
 * appends a spaces count — this API layer has no hidden-file flag or spaces
 * concept, so the text is just "N items with SIZE in total (X files, Y folders)".
 */
export default function ListInfo({resources}: {resources: Resource[]}) {
    // While selecting, GtkActionBar occupies this slot instead.
    const {resources: selected} = useActiveSelection();
    const files = resources.filter((r) => r.type === 'file');
    const folders = resources.filter((r) => r.type === 'folder');
    const totalSize = files.reduce((sum, r) => sum + (Number.isFinite(r.size) ? r.size : 0), 0);
    const itemsCount = resources.length;

    const filesStr = `${files.length} file${files.length === 1 ? '' : 's'}`;
    const foldersStr = `${folders.length} folder${folders.length === 1 ? '' : 's'}`;
    const itemsStr = `${itemsCount} item${itemsCount === 1 ? '' : 's'}`;

    const text =
        totalSize > 0
            ? `${itemsStr} with ${formatSize(totalSize)} in total (${filesStr}, ${foldersStr})`
            : `${itemsStr} in total (${filesStr}, ${foldersStr})`;

    if (selected.length > 0) return null;

    return (
        <GtkBox className='h-[54px] items-center justify-center md:h-[47px]'>
            <GtkLabel className=''>{text}</GtkLabel>
        </GtkBox>
    );
}
