import FileNameModal from '@/screens/logged_in/modals/FileNameModal';
import {createGroup, fetchGroupByName, fetchGroups} from '@plaatfm/core/commands/remote/group';
import {useServerUrl} from '@plaatfm/core/context/server';
import {useNameForm} from '@/hooks/name_form';
import {validateGroupName} from '@/utils/validation/group';
import {navigateBack} from '@plaatfm/core/utils/navigation';

export default function CreateGroup() {
    const serverUrl = useServerUrl();
    const form = useNameForm('', validateGroupName);

    async function submit() {
        if (!form.check()) return;
        // A failed lookup means the name is free.
        const {group: existing} = await fetchGroupByName(serverUrl, form.name).catch(() => ({group: undefined}));
        if (existing) return form.setFieldError(`Group "${form.name}" already exists`);

        form.request.start();
        const {group, error} = await createGroup(serverUrl, {displayName: form.name});
        if (error || !group) return form.request.fail(error ?? 'Failed to create group');
        void fetchGroups(serverUrl);
        form.request.complete();
    }

    return (
        <FileNameModal
            heading='Create group'
            label='Group name'
            confirmLabel='Create'
            name={form.name}
            fieldError={form.fieldError}
            canSave={form.canSave}
            saving={form.request.saving}
            error={form.request.error}
            onChange={form.setName}
            onSubmit={() => void submit()}
            onCancel={() => void navigateBack()}
        />
    );
}
