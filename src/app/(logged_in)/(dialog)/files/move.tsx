import {LocationPickerController} from '@/screens/logged_in/files/LocationPicker';
import {usePropsFromParams} from '@/hooks/props_from_params';
import {useFormRequest, type Submission} from '@/hooks/form_request';
import {confirm} from '@plaatfm/core/utils/dialogs_store';
import {useExtensionBus} from '@plaatfm/extension-system/bus';
import {navigateBack} from '@plaatfm/core/utils/navigation';
import {joinPath} from '@plaatfm/core/utils/path';

export default function Move() {
    const {driveId, path, paths, names} = usePropsFromParams<{
        driveId: string;
        path: string;
        paths: string[];
        names: string[];
    }>();
    const {request} = useExtensionBus();
    const form = useFormRequest();

    return (
        <LocationPickerController
            driveId={driveId}
            initialPath={path}
            saving={form.saving}
            error={form.error}
            submitButtonTitle='Move here'
            onConfirm={async (folder) => {
                const submissions: Submission[] = [];
                for (const [index, from] of paths.entries()) {
                    const to = joinPath(folder.path, names[index]);
                    const found = (await request('file.exists', [driveId, to])) as {exists?: boolean} | undefined;
                    let overwrite = false;
                    if (found?.exists) {
                        if (!(await confirm(`"${names[index]}" already exists in this location. Replace it?`))) break;
                        overwrite = true;
                    }
                    submissions.push(['file.move', [driveId, from, to, overwrite]]);
                }
                if (submissions.length) await form.send(submissions);
            }}
            onCancel={() => void navigateBack()}
        />
    );
}
