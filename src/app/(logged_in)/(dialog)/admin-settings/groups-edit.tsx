import {withDatabase, withObservables} from '@nozbe/watermelondb/react';
import {useEffect, useState} from 'react';

import AdwSpinner from '@plaatfm/ui/AdwSpinner';
import AdwStatusPage from '@plaatfm/ui/AdwStatusPage';
import GtkBox from '@plaatfm/ui/GtkBox';
import FileNameModal from '@/screens/logged_in/modals/FileNameModal';
import {fetchGroupById, fetchGroupByName, updateGroup} from '@plaatfm/core/commands/remote/group';
import {useServerUrl} from '@plaatfm/core/context/server';
import {usePropsFromParams} from '@/hooks/props_from_params';
import {useNameForm} from '@/hooks/name_form';
import {validateGroupName} from '@/utils/validation/group';
import {observeGroup} from '@plaatfm/core/queries/servers/group';
import {navigateBack} from '@plaatfm/core/utils/navigation';

import type {Database} from '@nozbe/watermelondb';
import type GroupModel from '@plaatfm/core/database/models/server/group';

/**
 * Edit-group dialog route. Only the group id travels in the params; the group is observed from the
 * database (`observeGroup`) and `fetchGroupById` fires as the sync trigger that populates the row.
 */
function EditGroupForm({group}: {group: GroupModel}) {
    const serverUrl = useServerUrl();
    const form = useNameForm(group.displayName ?? '', validateGroupName);

    async function submit() {
        if (!form.check()) return;
        if (form.name !== group.displayName) {
            // A failed lookup means the name is free.
            const {group: existing} = await fetchGroupByName(serverUrl, form.name).catch(() => ({group: undefined}));
            if (existing) return form.setFieldError(`Group "${form.name}" already exists`);
        }
        form.request.start();
        const {error} = await updateGroup(serverUrl, group.id!, {displayName: form.name});
        if (error) return form.request.fail(error);
        form.request.complete();
    }

    return (
        <FileNameModal
            heading='Edit group'
            label='Group name'
            confirmLabel='Save'
            name={form.name}
            fieldError={form.fieldError}
            canSave={form.canSave && form.name !== (group.displayName ?? '')}
            saving={form.request.saving}
            error={form.request.error}
            onChange={form.setName}
            onSubmit={() => void submit()}
            onCancel={() => void navigateBack()}
        />
    );
}

function EditGroupLoader({groupId, groupModel}: {groupId: string; groupModel?: GroupModel}) {
    const serverUrl = useServerUrl();
    const [loadFailed, setLoadFailed] = useState(false);

    useEffect(() => {
        if (!groupId || !serverUrl) return;
        let cancelled = false;
        void fetchGroupById(serverUrl, groupId).then(({error}) => {
            if (!cancelled && error) setLoadFailed(true);
        });
        return () => {
            cancelled = true;
        };
    }, [groupId, serverUrl]);

    if (loadFailed) {
        return (
            <GtkBox className='flex-1'>
                <AdwStatusPage icon='circle-slash' compact title='Failed to load group.' />
            </GtkBox>
        );
    }
    if (!groupModel) {
        return (
            <GtkBox className='flex-1 items-center justify-center'>
                <AdwSpinner />
            </GtkBox>
        );
    }
    return <EditGroupForm group={groupModel} />;
}

const enhanceGroup = withObservables(['groupId'], ({database, groupId}: {database: Database; groupId: string}) => ({
    groupModel: observeGroup(database, groupId),
}));

const ConnectedEditGroupForm = withDatabase(enhanceGroup(EditGroupLoader));

export default function EditGroup() {
    const {groupId} = usePropsFromParams<{groupId: string}>();

    if (!groupId) {
        return (
            <GtkBox className='flex-1'>
                <AdwStatusPage icon='circle-slash' compact title='No group selected.' />
            </GtkBox>
        );
    }

    return <ConnectedEditGroupForm groupId={groupId} />;
}
