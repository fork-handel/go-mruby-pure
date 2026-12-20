import {useState} from 'react';
import AdwDialog from '@/components/adw/AdwDialog';
import type {Resource} from '@/api/rest/webdav';
import ResourceList from '@/extensions/files/components/ResourceList';
import {FileNameField} from '@/components/logged_in/modals/FileNameModal';
import {validateResourceName} from '@/extensions/files/components/modals/CreateFolderModal';
import GtkBox from '@/components/adw/GtkBox';
import GtkLabel from '@/components/adw/GtkLabel';
import GtkButton from '@/components/adw/GtkButton';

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
 * The `chooseFileName` step (save-as) goes through FileNameField
 * (external/FileNameModal.tsx's input-only piece) instead of a bare
 * `TextInput`, so it gets the same name validation as CreateFolderModal.tsx
 * — against the resources already displayed in the open folder.
 */
export default function LocationPickerModal({
    resources,
    loading,
    currentFolder,
    submitButtonTitle = 'Select this location',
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
    /** Save-as flows ask for a file name alongside the destination folder. */
    chooseFileName?: boolean;
    chooseFileNameSuggestion?: string;
    onNavigate: (folder: Resource) => void;
    onConfirm: (folder: Resource, options?: {fileName?: string}) => void;
    onCancel: () => void;
}) {
    const [fileName, setFileName] = useState(chooseFileNameSuggestion);
    const fileNameError = chooseFileName ? validateResourceName(fileName, resources) : undefined;

    return (
        <AdwDialog title={currentFolder.name || '/'} onClose={onCancel} contentWidth={512}>
            <GtkBox className='flex-col'>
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
                <GtkBox className='gap-2 border-t p-3'>
                    {chooseFileName ? (
                        <FileNameField name={fileName} onChangeText={setFileName} errorMessage={fileNameError} />
                    ) : null}
                    <GtkButton
                        accessibilityRole='button'
                        accessibilityLabel={submitButtonTitle}
                        testID={submitButtonTitle}
                        variant='suggested-action'
                        disabled={chooseFileName && (!fileName.trim() || !!fileNameError)}
                        onPress={() =>
                            onConfirm(currentFolder, chooseFileName ? {fileName: fileName.trim()} : undefined)
                        }
                        className='items-center px-3 py-2'
                    >
                        <GtkLabel className=''>{submitButtonTitle}</GtkLabel>
                    </GtkButton>
                </GtkBox>
            </GtkBox>
        </AdwDialog>
    );
}
