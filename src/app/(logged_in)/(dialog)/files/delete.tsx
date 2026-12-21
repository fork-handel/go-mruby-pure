import ConfirmModal from '@/components/logged_in/modals/ConfirmModal';
import {usePropsFromParams} from '@/hooks/props_from_params';
import {useSubmit} from '@/hooks/use_submit';
import {navigateBack} from '@/utils/navigation';

export default function Delete() {
    const {driveId, paths, ids, names} = usePropsFromParams<{
        driveId: string;
        paths: string[];
        ids: string[];
        names: string[];
    }>();
    const submit = useSubmit();

    return (
        <ConfirmModal
            message={paths.length === 1 ? `Delete ${names[0]}?` : `Delete ${paths.length} items?`}
            confirmLabel='Delete'
            destructive
            onConfirm={async () => {
                await submit(
                    paths.map((path, index): [string, unknown[]] => ['file.delete', [driveId, path, ids[index]]]),
                    'Failed to delete',
                );
            }}
            onCancel={() => void navigateBack()}
        />
    );
}
