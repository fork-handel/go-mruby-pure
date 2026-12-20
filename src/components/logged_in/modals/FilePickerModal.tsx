import AdwDialog from '@/components/adw/AdwDialog';
import type {Resource} from '@/api/rest/webdav';
import ResourceList from '@/extensions/files/components/ResourceList';
import GtkBox from '@/components/adw/GtkBox';

/**
 * Port of web-pkg/src/components/Modals/FilePickerModal.vue: pick a file, as
 * opposed to LocationPickerModal.tsx, which picks a destination folder.
 *
 * Web embeds an iframe of the files app itself in "embed" mode
 * (`embed-target=file`, `embed-file-types=...`) and listens for a
 * `postMessage` once a file is picked — same approach LocationPickerModal.tsx
 * already takes for folders, reusing the plain `ResourceList` instead of an
 * iframe. This follows that file's structure exactly, swapping "confirm the
 * open folder"for"tap a file to pick it", and filtering the list to
 * `allowedFileTypes` (Vue's `embed-file-types` query param) client-side.
 */
export default function FilePickerModal({
    resources,
    loading,
    currentFolder,
    allowedFileTypes = [],
    onNavigate,
    onConfirm,
    onCancel,
}: {
    /** The currently displayed folder's contents; the caller re-fetches on navigate. */
    resources: Resource[];
    loading?: boolean;
    currentFolder: Resource;
    /** Extensions or mime types the picker restricts file selection to; empty allows any file. */
    allowedFileTypes?: string[];
    onNavigate: (folder: Resource) => void;
    onConfirm: (file: Resource) => void;
    onCancel: () => void;
}) {
    const isPickable = (resource: Resource) => {
        if (resource.type === 'folder') return true;
        if (allowedFileTypes.length === 0) return true;
        const extension = resource.name.split('.').pop()?.toLowerCase();
        return allowedFileTypes.some((allowed) => allowed.toLowerCase() === extension || allowed === resource.mime);
    };

    const visibleResources = resources.filter(isPickable);

    return (
        <AdwDialog title={currentFolder.name || '/'} onClose={onCancel} contentWidth={512}>
            <GtkBox className='h-[480px] flex-col'>
                <GtkBox className='flex-1'>
                    <ResourceList
                        resources={visibleResources}
                        loading={loading}
                        activateOnSingleTap
                        onOpen={(resource) => (resource.type === 'folder' ? onNavigate(resource) : onConfirm(resource))}
                        onAct={(picked) => {
                            const file = picked.find((r) => r.type !== 'folder');
                            if (file) onConfirm(file);
                        }}
                    />
                </GtkBox>
            </GtkBox>
        </AdwDialog>
    );
}
