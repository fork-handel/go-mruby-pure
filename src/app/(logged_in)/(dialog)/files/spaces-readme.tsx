import FileNameModal from '@/components/logged_in/modals/FileNameModal';
import {usePropsFromParams} from '@/hooks/props_from_params';
import {useSubmit} from '@/hooks/use_submit';
import {navigateBack} from '@/utils/navigation';

export default function SpacesReadme() {
    const {driveId} = usePropsFromParams<{driveId: string}>();
    const submit = useSubmit();

    return (
        <FileNameModal
            initialName={''}
            label='Readme content'
            confirmLabel='Save'
            onConfirm={async (value) => {
                await submit(
                    [['space.edit-readme', [driveId, value]]],
                    'Failed to change space description',
                    'Space description was changed successfully',
                );
            }}
            onCancel={() => void navigateBack()}
        />
    );
}
