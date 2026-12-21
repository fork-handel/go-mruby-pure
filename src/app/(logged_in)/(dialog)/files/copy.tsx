import {LocationPickerController} from '@/components/logged_in/files/LocationPicker';
import {usePropsFromParams} from '@/hooks/props_from_params';
import {useSubmit, type Submission} from '@/hooks/use_submit';
import {confirm} from '@/store/dialogs_store';
import {useExtensionBus} from '@plaatfm/extension-system/bus';
import {navigateBack} from '@/utils/navigation';
import {joinPath} from '@/utils/path';

export default function Copy() {
    const {driveId, path, paths, names} = usePropsFromParams<{
        driveId: string;
        path: string;
        paths: string[];
        names: string[];
    }>();
    const {request} = useExtensionBus();
    const submit = useSubmit();

    return (
        <LocationPickerController
            driveId={driveId}
            initialPath={path}
            submitButtonTitle='Copy here'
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
                    submissions.push(['file.copy', [driveId, from, to, overwrite]]);
                }
                await submit(submissions, 'Failed to copy');
            }}
            onCancel={() => void navigateBack()}
        />
    );
}
