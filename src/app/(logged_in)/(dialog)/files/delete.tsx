import ConfirmDialog from '@/components/dialogs/ConfirmDialog';
import {useFormRequest} from '@/hooks/form_request';
import {usePropsFromParams} from '@/hooks/props_from_params';
import {navigateBack} from '@plaatfm/core/utils/navigation';

export default function Delete() {
    const {driveId, paths, ids, names} = usePropsFromParams<{
        driveId: string;
        paths: string[];
        ids: string[];
        names: string[];
    }>();
    const request = useFormRequest();

    return (
        <ConfirmDialog
            heading={paths.length === 1 ? `Delete ${names[0]}?` : `Delete ${paths.length} items?`}
            confirmLabel='Delete'
            destructive
            saving={request.saving}
            error={request.error}
            onSubmit={() =>
                void request.send(
                    paths.map((path, index): [string, unknown[]] => ['file.delete', [driveId, path, ids[index]]]),
                )
            }
            onCancel={() => void navigateBack()}
        />
    );
}
