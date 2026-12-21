import ConfirmModal from '@/components/logged_in/modals/ConfirmModal';
import {usePropsFromParams} from '@/hooks/props_from_params';
import {useSubmit} from '@/hooks/use_submit';
import {navigateBack} from '@/utils/navigation';

export default function DeletePermanently() {
    const {driveId, ids, names} = usePropsFromParams<{driveId: string; ids: string[]; names: string[]}>();
    const submit = useSubmit();

    return (
        <ConfirmModal
            message={
                ids.length === 1
                    ? `Permanently delete »${names[0]}«? This action cannot be undone.`
                    : `Permanently delete ${ids.length} items? This action cannot be undone.`
            }
            confirmLabel='Permanently delete'
            destructive
            onConfirm={async () => {
                await submit(
                    ids.map((id): [string, unknown[]] => ['trash.delete-permanently', [driveId, id]]),
                    'Failed to permanently delete',
                );
            }}
            onCancel={() => void navigateBack()}
        />
    );
}
