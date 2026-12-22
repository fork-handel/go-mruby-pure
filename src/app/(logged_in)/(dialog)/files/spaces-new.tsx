import CreateSpaceModal, {type CreateSpaceValues} from '@/screens/logged_in/files/modals/CreateSpaceModal';
import {isValid, useFormState} from '@/hooks/form_state';
import {useFormRequest} from '@/hooks/form_request';
import {usePropsFromParams} from '@/hooks/props_from_params';
import {navigateBack} from '@plaatfm/core/utils/navigation';
import {validateSpaceName} from '@/utils/validation/resource';
import type {Resource} from '@plaatfm/core/client/rest/webdav';

/** A new space, empty, or (with `resources`) one filled from a selection in a personal drive. */
export default function SpacesNew() {
    const {sourceDriveId, resources} = usePropsFromParams<{sourceDriveId?: string; resources?: Resource[]}>();
    const {values, errors, set, setErrors} = useFormState<CreateSpaceValues>({name: 'New space', subtitle: ''});
    const request = useFormRequest();
    const fromSelection = !!(resources && sourceDriveId);

    function submit() {
        const next = {name: validateSpaceName(values.name)};
        setErrors(next);
        if (!isValid(next)) return;
        void request.send(
            fromSelection
                ? [['file.create-space-from-resource', [sourceDriveId, resources, values.name]]]
                : [['space.create', [values.name, values.subtitle ? {subtitle: values.subtitle} : undefined]]],
            'Space was created successfully',
        );
    }

    return (
        <CreateSpaceModal
            values={values}
            errors={errors}
            withOptions={!fromSelection}
            canSave={values.name.trim() !== ''}
            saving={request.saving}
            error={request.error}
            onChange={set}
            onSubmit={submit}
            onCancel={() => void navigateBack()}
        />
    );
}
