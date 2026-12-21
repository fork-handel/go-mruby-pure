import type {Resource} from '@/api/rest/webdav';
import FileNameModal from '@/components/logged_in/modals/FileNameModal';

/**
 * Port of web-app-files/src/components/Modals/CreateFolderModal.vue, minus
 * the vault/end-to-end-encryption step — no vault claim registry exists in
 * this app (see actions/spaces.ts's header comment), so this is just the
 * "name" step, delegated to FileNameModal.tsx (external/FileNameModal.vue's
 * port) — the same name-entry-with-validation prompt as the save-as flow
 * (LocationPickerModal.tsx), configured with a "Folder name" label and
 * `validateResourceName` below instead of a file-name validator.
 *
 * Validation mirrors useIsResourceNameValid's `isFileNameValid`: non-empty,
 * no "/" or "\", not "." or "..", no leading/trailing whitespace, <=256
 * bytes, and not already taken by a sibling in `resources`.
 */
const MAX_NAME_BYTES = 256;

export function validateResourceName(name: string, resources: readonly {name: string}[]): string | undefined {
    if (!name) return 'The name cannot be empty';
    if (name.includes('/')) return 'The name cannot contain "/"';
    if (name.includes('\\')) return 'The name cannot contain "\\"';
    if (name === '.') return 'The name cannot be equal to "."';
    if (name === '..') return 'The name cannot be equal to ".."';
    if (name.trim() !== name) return 'The name cannot start or end with whitespace';
    if (new TextEncoder().encode(name).length > MAX_NAME_BYTES) return 'The name is too long';
    if (resources.some((r) => r.name === name)) return `The name »${name}« is already taken`;
    return undefined;
}

export default function CreateFolderModal({
    resources,
    initialName = 'New folder',
    onConfirm,
    onCancel,
}: {
    /** Siblings in the target folder, for the name-collision check. */
    resources: Resource[];
    initialName?: string;
    onConfirm: (name: string) => Promise<void>;
    onCancel: () => void;
}) {
    return (
        <FileNameModal
            initialName={initialName}
            label='Folder name'
            confirmLabel='Create'
            validate={(name) => validateResourceName(name, resources)}
            onConfirm={onConfirm}
            onCancel={onCancel}
        />
    );
}
