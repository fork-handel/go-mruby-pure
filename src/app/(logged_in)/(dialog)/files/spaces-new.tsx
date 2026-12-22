import CreateSpaceModal from '@/screens/logged_in/files/modals/CreateSpaceModal';
import {usePropsFromParams} from '@/hooks/props_from_params';
import {useSubmit} from '@/hooks/use_submit';
import {navigateBack} from '@/utils/navigation';
import type {Resource} from '@/api/rest/webdav';


/** A new space, empty, or (with `resources`) one filled from a selection in a personal drive. */
export default function SpacesNew() {
    const {sourceDriveId, resources} = usePropsFromParams<{sourceDriveId?: string; resources?: Resource[]}>();
    const submit = useSubmit();

    return (
        <CreateSpaceModal
            withOptions={!(resources && sourceDriveId)}
            onCancel={() => void navigateBack()}
            onConfirm={async (name, options) => {
                await submit(
                    resources && sourceDriveId
                        ? [['file.create-space-from-resource', [sourceDriveId, resources, name]]]
                        : [['space.create', [name, options]]],
                    'Failed to create space',
                    'Space was created successfully',
                );
            }}
        />
    );
}
