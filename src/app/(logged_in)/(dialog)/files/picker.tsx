import {useEffect, useState} from 'react';
import {
    FilePickerController,
    LocationPickerController,
    SaveAsController,
} from '@/screens/logged_in/files/LocationPicker';
import {usePickerState} from '@/hooks/pickers';
import {getPickerRequest, settlePicker, type PickerResult} from '@plaatfm/core/utils/pickers_store';
import {navigateBack} from '@plaatfm/core/utils/navigation';

/**
 * Picker dialog route. The request lives in pickers_store (see
 * PickerHost, which navigates here when one appears); confirming settles
 * the picker promise, and leaving without confirming settles it null —
 * but only if this route's request is still the pending one.
 */
export default function Picker() {
    const {request} = usePickerState();
    const [captured] = useState(request);

    useEffect(
        () => () => {
            if (captured && getPickerRequest() === captured) settlePicker(null);
        },
        [captured],
    );

    if (!captured) return null;

    const cancel = () => {
        settlePicker(null);
        void navigateBack();
    };
    const confirm = (result: PickerResult) => {
        settlePicker(result);
        void navigateBack();
    };

    if (captured.kind === 'location') {
        return (
            <LocationPickerController
                driveId={captured.driveId}
                initialPath={captured.initialPath}
                submitButtonTitle={captured.submitButtonTitle}
                onConfirm={(folder) => confirm(folder.path)}
                onCancel={cancel}
            />
        );
    }
    if (captured.kind === 'file') {
        return (
            <FilePickerController
                driveId={captured.driveId}
                initialPath={captured.initialPath}
                allowedFileTypes={[...captured.allowedFileTypes]}
                onConfirm={(file) => confirm(file)}
                onCancel={cancel}
            />
        );
    }
    return (
        <SaveAsController
            driveId={captured.driveId}
            initialPath={captured.initialPath}
            originalResourceName={captured.originalResourceName}
            onSave={(folder, fileName) => confirm({path: folder.path, fileName})}
            onCancel={cancel}
        />
    );
}
