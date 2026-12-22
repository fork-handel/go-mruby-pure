import ConfirmDialog from '@/components/dialogs/ConfirmDialog';
import {useFormRequest} from '@/hooks/form_request';
import {usePropsFromParams} from '@/hooks/props_from_params';
import {navigateBack} from '@plaatfm/core/utils/navigation';

export default function DeletePermanently() {
    const {driveId, ids, names} = usePropsFromParams<{driveId: string; ids: string[]; names: string[]}>();
    const request = useFormRequest();

    return (
        <ConfirmDialog
            heading={ids.length === 1 ? `Permanently delete »${names[0]}«?` : `Permanently delete ${ids.length} items?`}
            body='This action cannot be undone.'
            confirmLabel='Permanently delete'
            destructive
            saving={request.saving}
            error={request.error}
            onSubmit={() =>
                void request.send(ids.map((id): [string, unknown[]] => ['trash.delete-permanently', [driveId, id]]))
            }
            onCancel={() => void navigateBack()}
        />
    );
}
