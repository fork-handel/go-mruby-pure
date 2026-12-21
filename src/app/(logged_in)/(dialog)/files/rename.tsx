import FileNameModal from '@/components/logged_in/modals/FileNameModal';
import {usePropsFromParams} from '@/hooks/props_from_params';
import {useSubmit} from '@/hooks/use_submit';
import {navigateBack} from '@/utils/navigation';
import {joinPath, parentPath} from '@/utils/path';

export default function Rename() {
    const {driveId, path, name} = usePropsFromParams<{driveId: string; path: string; name: string}>();
    const submit = useSubmit();

    return (
        <FileNameModal
            initialName={name}
            label='Rename'
            confirmLabel='Rename'
            onConfirm={async (next) => {
                if (!next || next === name) return void navigateBack();
                await submit([['file.rename', [driveId, path, joinPath(parentPath(path), next)]]], 'Failed to rename');
            }}
            onCancel={() => void navigateBack()}
        />
    );
}
