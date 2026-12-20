import {withDatabase, withObservables} from '@nozbe/watermelondb/react';
import {useEffect, useRef, useState} from 'react';

import AdwAlertDialog from '@/components/adw/AdwAlertDialog';
import AdwEntryRow from '@/components/adw/AdwEntryRow';
import AdwPreferencesGroup from '@/components/adw/AdwPreferencesGroup';
import AdwSpinner from '@/components/adw/AdwSpinner';
import AdwStatusPage from '@/components/adw/AdwStatusPage';
import GtkBox from '@/components/adw/GtkBox';
import {fetchGroupById, fetchGroupByName, updateGroup} from '@/actions/remote/group';
import {useServerUrl} from '@/context/server';
import {usePropsFromParams} from '@/hooks/props_from_params';
import {observeGroup} from '@/queries/servers/group';
import {navigateBack} from '@/utils/navigation';

import type {Database} from '@nozbe/watermelondb';
import type GroupModel from '@/database/models/server/group';

/**
 * Edit-group dialog route, presented transparentModal by the (dialog)
 * group's stack. Only the group id travels in the params (see
 * extensions/files/components/sheets.ts); the group is observed from the
 * database (`observeGroup`, mattermost's connector pattern) and
 * `fetchGroupById` fires as the sync trigger that populates the row.
 */
function EditGroupForm({groupId, groupModel}: {groupId: string; groupModel?: GroupModel}) {
    const serverUrl = useServerUrl();
    const [loadFailed, setLoadFailed] = useState(false);
    const [displayName, setDisplayName] = useState('');
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(false);

    // The form field initializes once from the observed row; later emissions
    // (e.g. our own save) must not clobber what the user is typing.
    const initialized = useRef(false);
    useEffect(() => {
        if (groupModel && !initialized.current) {
            initialized.current = true;
            setDisplayName(groupModel.displayName ?? '');
        }
    }, [groupModel]);

    useEffect(() => {
        if (!groupId || !serverUrl) return;
        let cancelled = false;
        void fetchGroupById(serverUrl, groupId).then(({error: fetchError}) => {
            if (!cancelled && fetchError) {
                setLoadFailed(true);
            }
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

    const currentGroup = groupModel;
    const dirty = displayName !== (currentGroup.displayName ?? '');

    async function validate(name: string) {
        if (name.trim() === '') {
            setError('Group name cannot be empty');
            return false;
        }
        if (name.length > 255) {
            setError('Group name cannot exceed 255 characters');
            return false;
        }
        if (name !== currentGroup.displayName) {
            try {
                const {group: existing} = await fetchGroupByName(serverUrl, name);
                if (existing) {
                    setError(`Group "${name}" already exists`);
                    return false;
                }
            } catch {
                // A failed lookup means the name is free
            }
        }
        setError('');
        return true;
    }

    async function handleSave() {
        if (!(await validate(displayName))) return;
        setBusy(true);
        try {
            const {error: saveError} = await updateGroup(serverUrl, currentGroup.id!, {displayName});
            if (saveError) throw saveError;
            void navigateBack();
        } catch (e) {
            setError(e instanceof Error ? e.message : 'Failed to edit group');
        } finally {
            setBusy(false);
        }
    }

    return (
        <AdwAlertDialog
            heading='Edit group'
            closeResponse='cancel'
            onResponse={(id) => {
                if (id === 'cancel') {
                    void navigateBack();
                    return;
                }
                void handleSave();
            }}
            responses={[
                {id: 'cancel', label: 'Cancel'},
                {id: 'save', label: 'Save', appearance: 'suggested', enabled: !busy && dirty && !!displayName.trim()},
            ]}
        >
            <GtkBox className='w-full gap-2 self-stretch'>
                <AdwPreferencesGroup>
                    <AdwEntryRow
                        title='Group name'
                        testID='Group name'
                        value={displayName}
                        onChangeText={(v) => {
                            setDisplayName(v);
                            if (error) setError('');
                        }}
                        autoFocus
                        error={error || undefined}
                    />
                </AdwPreferencesGroup>
            </GtkBox>
        </AdwAlertDialog>
    );
}

const enhanceGroup = withObservables(['groupId'], ({database, groupId}: {database: Database; groupId: string}) => ({
    groupModel: observeGroup(database, groupId),
}));

const ConnectedEditGroupForm = withDatabase(enhanceGroup(EditGroupForm));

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
