import {useState} from 'react';
import type {Resource} from '@plaatfm/core/client/rest/webdav';
import ResourceList from '@/screens/logged_in/files/ResourceList';
import DialogEntry from '@/components/dialogs/DialogEntry';
import DialogFields from '@/components/dialogs/DialogFields';
import {validateResourceName} from '@/utils/validation/resource';
import GtkBox from '@plaatfm/ui/GtkBox';
import PickerDialog from '@/components/dialogs/PickerDialog';

/**
 * Port of web-pkg/src/components/Modals/LocationPickerModal.vue: pick a
 * destination folder (used by move/copy/save-as flows), as opposed to Vue's
 * FilePickerModal.vue (ported here as FilePickerModal.tsx, its sibling),
 * which picks a file.
 *
 * Same reused-ResourceList approach Vue takes with an embedded iframe
 * instead. Unlike a file pick, selecting a folder here doesn't happen by
 * tapping it (tapping navigates into it) — the caller confirms the
 * *currently open* folder via the "Select this location" button, mirroring
 * `embed-submit-button-title`.
 *
 * The `chooseFileName` step (save-as) is an entry row with the same name
 * validation as CreateFolderModal.tsx, against the resources already
 * displayed in the open folder.
 */
export default function LocationPickerModal({
    resources,
    loading,
    currentFolder,
    submitButtonTitle = 'Select this location',
    saving = false,
    error,
    chooseFileName = false,
    chooseFileNameSuggestion = '',
    onNavigate,
    onConfirm,
    onCancel,
}: {
    /** The currently displayed folder's contents; the caller re-fetches on navigate. */
    resources: Resource[];
    loading?: boolean;
    /** The folder that "Select this location" will confirm. */
    currentFolder: Resource;
    submitButtonTitle?: string;
    saving?: boolean;
    error?: string;
    /** Save-as flows ask for a file name alongside the destination folder. */
    chooseFileName?: boolean;
    chooseFileNameSuggestion?: string;
    onNavigate: (folder: Resource) => void;
    onConfirm: (folder: Resource, options?: {fileName?: string}) => void;
    onCancel: () => void;
}) {
    const [fileName, setFileName] = useState(chooseFileNameSuggestion);
    const [fileNameError, setFileNameError] = useState<string>();

    // Validation runs on submit.
    function submit() {
        if (chooseFileName) {
            const found = validateResourceName(fileName.trim(), resources);
            setFileNameError(found);
            if (found) return;
        }
        onConfirm(currentFolder, chooseFileName ? {fileName: fileName.trim()} : undefined);
    }

    return (
        <PickerDialog
            title={currentFolder.name || '/'}
            width={512}
            confirmLabel={submitButtonTitle}
            canSave={!chooseFileName || !!fileName.trim()}
            saving={saving}
            error={error}
            onSubmit={submit}
            onCancel={onCancel}
        >
            <GtkBox className='h-[380px] flex-1'>
                <ResourceList
                    resources={resources.filter((r) => r.type === 'folder')}
                    loading={loading}
                    testIDPrefix='picker'
                    activateOnSingleTap
                    onOpen={(resource) => onNavigate(resource)}
                    onAct={(picked) => picked[0] && onNavigate(picked[0])}
                />
            </GtkBox>
            {chooseFileName ? (
                <DialogFields onSubmit={submit}>
                    <DialogEntry
                        title='File name'
                        value={fileName}
                        onChangeText={(v) => {
                            setFileName(v);
                            setFileNameError(undefined);
                        }}
                        error={fileNameError}
                    />
                </DialogFields>
            ) : null}
        </PickerDialog>
    );
}
