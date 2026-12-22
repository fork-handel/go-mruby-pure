import {useState} from 'react';
import AdwAlertDialog from '@plaatfm/ui/AdwAlertDialog';
import AdwEntryRow from '@plaatfm/ui/AdwEntryRow';
import AdwPreferencesGroup from '@plaatfm/ui/AdwPreferencesGroup';
import {createGroup, fetchGroupByName} from '@/commands/remote/group';
import {useServerUrl} from '@/context/server';
import type {Group} from '@/api/rest/types';
import GtkBox from '@plaatfm/ui/GtkBox';

/**
 * Groups/CreateGroupModal.vue, as an `AdwAlertDialog` body on the create-group dialog route.
 * Validation mirrors the Vue: non-empty, <=255 chars, and a name-collision
 * check via a lookup GET (the Vue does the same, catching the 404 as
 * "available"). Validation runs on submit so the confirm action stays
 * clickable (the e2e "create a group that already exists" scenario presses
 * Create and expects the error).
 */
export default function CreateGroupModal({
    onClose,
    onCreated,
}: {
    onClose: () => void;
    onCreated: (group: Group) => void;
}) {
    const serverUrl = useServerUrl();
    const [displayName, setDisplayName] = useState('');
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(false);

    async function validate(name: string) {
        const trimmed = name.trim();
        if (trimmed === '') {
            setError('Group name cannot be empty');
            return false;
        }
        if (name.length > 255) {
            setError('Group name cannot exceed 255 characters');
            return false;
        }
        try {
            const {group} = await fetchGroupByName(serverUrl, name);
            if (group) {
                setError(`Group "${name}" already exists`);
                return false;
            }
        } catch {
            // A failed lookup means the name is free, same as the Vue source's empty catch
        }
        setError('');
        return true;
    }

    async function handleCreate() {
        if (!(await validate(displayName))) return;
        setBusy(true);
        try {
            const {group, error} = await createGroup(serverUrl, {displayName});
            if (error || !group) throw error ?? new Error('Failed to create group');
            setDisplayName('');
            onCreated(group);
            onClose();
        } catch (e) {
            setError(e instanceof Error ? e.message : 'Failed to create group');
        } finally {
            setBusy(false);
        }
    }

    return (
        <AdwAlertDialog
            heading='Create group'
            closeResponse='cancel'
            onResponse={(id) => {
                if (id === 'cancel') return onClose();
                void handleCreate();
            }}
            responses={[
                {id: 'cancel', label: 'Cancel'},
                {id: 'create', label: 'Create', appearance: 'suggested', enabled: !busy && !!displayName.trim()},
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
