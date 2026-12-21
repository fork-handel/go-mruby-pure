import FileNameModal from '@/components/logged_in/modals/FileNameModal';
import {usePropsFromParams} from '@/hooks/props_from_params';
import {useSubmit} from '@/hooks/use_submit';
import {navigateBack} from '@/utils/navigation';

export default function SpacesRename() {
    const {driveId, name} = usePropsFromParams<{driveId: string; name: string}>();
    const submit = useSubmit();

    return (
        <FileNameModal
            initialName={name}
            label='Space name'
            confirmLabel='Rename'
            onConfirm={async (value) => {
                await submit(
                    [['space.rename', [driveId, {name: value}]]],
                    'Failed to rename space',
                    'Space name was changed successfully',
                );
            }}
            onCancel={() => void navigateBack()}
        />
    );
}
