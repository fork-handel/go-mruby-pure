import {useState} from 'react';
import {fetchUserById, updateUser} from '@/commands/remote/user';
import {useServerUrl} from '@/context/server';
import type {User} from '@/api/rest/types';
import {ModalCard} from '@/components/logged_in/admin-settings/users/CreateUserModal';
import GtkBox from '@plaatfm/ui/GtkBox';
import GtkLabel from '@plaatfm/ui/GtkLabel';
import GtkButton from '@plaatfm/ui/GtkButton';

/** LoginModal.vue. `currentUserId` mirrors `useUserStore().user.id`. */
export default function LoginModal({
    users,
    currentUserId,
    onClose,
    onDone,
    onError,
}: {
    users: User[];
    currentUserId: string;
    onClose: () => void;
    onDone: (updatedUsers: User[]) => void;
    onError: (error: unknown) => void;
}) {
    const serverUrl = useServerUrl();
    const allAllowed = users.every((u) => u.accountEnabled !== false);
    const allForbidden = users.every((u) => u.accountEnabled === false);
    const [allowed, setAllowed] = useState<boolean | undefined>(allAllowed ? true : allForbidden ? false : undefined);
    const [submitting, setSubmitting] = useState(false);
    const currentUserSelected = users.some((u) => u.id === currentUserId);

    function close() {
        onClose();
    }

    async function confirm() {
        if (allowed === undefined) return;
        setSubmitting(true);
        try {
            const affected = users.filter((u) => u.id !== currentUserId);
            const results = await Promise.all(
                affected.map((u) => updateUser(serverUrl, u.id!, {accountEnabled: allowed})),
            );
            const succeededIds = affected.filter((_, i) => !results[i].error).map((u) => u.id);
            const failed = results.filter((r) => r.error);
            const fetched = await Promise.all(succeededIds.map((id) => fetchUserById(serverUrl, id!)));
            onDone(fetched.map((r) => r.user).filter((u): u is NonNullable<typeof u> => !!u) as User[]);
            if (failed.length) onError(failed[0].error);
            close();
        } catch (error) {
            onError(error);
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <ModalCard
            title='Login'
            confirmLabel='Save'
            onClose={close}
            onConfirm={confirm}
            confirmTestID='Save'
            confirmDisabled={submitting || allowed === undefined}
        >
            <GtkLabel className='mb-1'>Login *</GtkLabel>
            <GtkBox className='flex-row gap-2'>
                {[
                    {label: 'Allowed', value: true},
                    {label: 'Forbidden', value: false},
                ].map((option) => (
                    <GtkButton
                        key={option.label}
                        testID={option.label}
                        accessibilityRole='radio'
                        accessibilityLabel={option.label}
                        accessibilityState={{checked: allowed === option.value}}
                        onPress={() => setAllowed(option.value)}
                        className={`rounded-lg border px-3 py-2 ${allowed === option.value ? '' : ''}`}
                    >
                        <GtkLabel className=''>{option.label}</GtkLabel>
                    </GtkButton>
                ))}
            </GtkBox>
            {currentUserSelected ? (
                <GtkLabel className='mt-1'>Your own login status will remain unchanged.</GtkLabel>
            ) : null}
        </ModalCard>
    );
}
