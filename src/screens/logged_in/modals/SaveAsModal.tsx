import type {Resource} from '@plaatfm/core/client/rest/webdav';
import LocationPickerModal from '@/screens/logged_in/modals/LocationPickerModal';

/**
 * Port of web-pkg/src/components/Modals/SaveAsModal.vue: "Save as" for an
 * editor — pick a destination folder and a file name, then the caller
 * writes `content` there and opens the result.
 *
 * Web's version drives an embedded location-picker iframe itself and calls
 * `clientService.webdav.putFileContents` + navigates to the editor route
 * directly. Neither the webdav client call nor routing belongs in a
 * presentational component, so this is a thin, purpose-configured wrapper
 * around LocationPickerModal.tsx (`chooseFileName` on, suggestion = the
 * original file's name) — the caller performs the actual save in `onSave`.
 */
export default function SaveAsModal({
    resources,
    loading,
    currentFolder,
    originalResourceName,
    onNavigate,
    onSave,
    onCancel,
}: {
    resources: Resource[];
    loading?: boolean;
    currentFolder: Resource;
    originalResourceName: string;
    onNavigate: (folder: Resource) => void;
    onSave: (folder: Resource, fileName: string) => void;
    onCancel: () => void;
}) {
    return (
        <LocationPickerModal
            resources={resources}
            loading={loading}
            currentFolder={currentFolder}
            chooseFileName
            chooseFileNameSuggestion={originalResourceName}
            submitButtonTitle='Save'
            onNavigate={onNavigate}
            onConfirm={(folder, options) => onSave(folder, options?.fileName ?? originalResourceName)}
            onCancel={onCancel}
        />
    );
}
