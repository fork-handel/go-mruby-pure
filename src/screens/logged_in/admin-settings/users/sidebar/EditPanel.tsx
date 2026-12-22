import {useEffect, useState} from 'react';
import {addGroupMember, removeGroupMember} from '@plaatfm/core/commands/remote/group';
import {updateDrive} from '@plaatfm/core/commands/remote/drive';
import {assignUserRole, fetchUserById, fetchUserByUsername, updateUser} from '@plaatfm/core/commands/remote/user';
import {useServerUrl} from '@plaatfm/core/context/server';
import type {Group, User} from '@plaatfm/core/client/rest/types';
import GroupSelect from '@/screens/logged_in/admin-settings/users/GroupSelect';
import type {Role} from '@/screens/logged_in/admin-settings/users/UsersList';
import UserInfoBox from '@/screens/logged_in/admin-settings/users/sidebar/UserInfoBox';
import QuotaSelect from '@/components/QuotaSelect';
import GtkBox from '@plaatfm/ui/GtkBox';
import AdwComboRow from '@plaatfm/ui/AdwComboRow';
import AdwEntryRow from '@plaatfm/ui/AdwEntryRow';
import AdwPreferencesGroup from '@plaatfm/ui/AdwPreferencesGroup';
import AdwSwitchRow from '@plaatfm/ui/AdwSwitchRow';
import CompareSaveDialog from '@/components/CompareSaveDialog';
import GtkLabel from '@plaatfm/ui/GtkLabel';
import GtkButton from '@plaatfm/ui/GtkButton';

type EditableUser = {
    onPremisesSamAccountName: string;
    displayName: string;
    mail: string;
    password: string;
    appRoleAssignments?: {appRoleId: string}[];
    accountEnabled?: boolean;
    memberOf: Group[];
    quotaTotal: number;
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function fieldsEqual(a: User, b: EditableUser) {
    return (
        a.onPremisesSamAccountName === b.onPremisesSamAccountName &&
        a.displayName === b.displayName &&
        a.mail === b.mail &&
        !b.password &&
        (a.appRoleAssignments?.[0]?.appRoleId ?? '') === (b.appRoleAssignments?.[0]?.appRoleId ?? '') &&
        (a.accountEnabled ?? true) === (b.accountEnabled ?? true) &&
        (a.drive?.quota?.total ?? 0) === b.quotaTotal &&
        sameIds(a.memberOf, b.memberOf)
    );
}

function sameIds(
    a?: Array<{id?: string} | Record<string, unknown>>,
    b?: Array<{id?: string} | Record<string, unknown>>,
) {
    const idsA = (a ?? []).map((x) => String((x as {id?: string}).id ?? '')).sort();
    const idsB = (b ?? []).map((x) => String((x as {id?: string}).id ?? '')).sort();
    return idsA.length === idsB.length && idsA.every((id, i) => id === idsB[i]);
}

function toEditable(user: User): EditableUser {
    return {
        onPremisesSamAccountName: user.onPremisesSamAccountName ?? '',
        displayName: user.displayName,
        mail: user.mail ?? '',
        password: '',
        appRoleAssignments: user.appRoleAssignments?.map((a) => ({
            appRoleId: String((a as {appRoleId?: string}).appRoleId ?? ''),
        })),
        accountEnabled: user.accountEnabled,
        memberOf: (user.memberOf as Group[] | undefined) ?? [],
        quotaTotal: user.drive?.quota?.total ?? 0,
    };
}

/**
 * EditPanel.vue. Silent-token-refresh-on-username-change
 * (authService.signinSilent) is dropped since this repo's client.ts already
 * re-authenticates lazily on the next 401 (see client.ts's `request()`).
 */
export default function EditPanel({
    user,
    roles,
    groups,
    applicationId,
    currentUserId,
    onSaved,
    onError,
}: {
    user: User;
    roles: Role[];
    groups: Group[];
    applicationId: string;
    currentUserId: string;
    onSaved: (updated: User) => void;
    onError: (error: unknown) => void;
}) {
    const serverUrl = useServerUrl();
    const [editUser, setEditUser] = useState<EditableUser>(() => toEditable(user));
    const [errors, setErrors] = useState<{userName?: string; displayName?: string; mail?: string}>({});
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        setEditUser(toEditable(user));
        setErrors({});
    }, [user]);

    const isLoginDisabled = currentUserId === user.id;
    const groupOptions = groups.filter(
        (g) => !editUser.memberOf.some((s) => s.id === g.id) && !g.groupTypes?.includes('ReadOnly'),
    );
    const dirty = !fieldsEqual(user, editUser);

    async function validateUserName(name: string) {
        if (name.trim() === '') return 'User name cannot be empty';
        if (name.includes(' ')) return 'User name cannot contain white spaces';
        if (!isNaN(parseInt(name[0] ?? '', 10))) return 'User name cannot start with a number';
        if (name.length > 255) return 'User name cannot exceed 255 characters';
        if (name !== user.onPremisesSamAccountName) {
            try {
                const {user: existing} = await fetchUserByUsername(serverUrl, name);
                if (existing) return `User "${name}" already exists`;
            } catch {
                return undefined;
            }
        }
        return undefined;
    }

    function validateDisplayName(name: string) {
        if (name.trim() === '') return 'First and last name cannot be empty';
        if (name.length > 255) return 'First and last name cannot exceed 255 characters';
        return undefined;
    }

    function validateEmail(mail: string) {
        return EMAIL_PATTERN.test(mail) ? undefined : 'Please enter a valid email';
    }

    function revert() {
        setEditUser(toEditable(user));
        setErrors({});
    }

    async function save() {
        const [userNameError, displayNameError, mailError] = await Promise.all([
            validateUserName(editUser.onPremisesSamAccountName),
            Promise.resolve(validateDisplayName(editUser.displayName)),
            Promise.resolve(validateEmail(editUser.mail)),
        ]);
        setErrors({userName: userNameError, displayName: displayNameError, mail: mailError});
        if (userNameError || displayNameError || mailError) return;

        setSaving(true);
        try {
            const patch: Record<string, unknown> = {};
            if (editUser.onPremisesSamAccountName !== user.onPremisesSamAccountName) {
                patch.onPremisesSamAccountName = editUser.onPremisesSamAccountName;
            }
            if (editUser.displayName !== user.displayName) patch.displayName = editUser.displayName;
            if (editUser.mail !== user.mail) patch.mail = editUser.mail;
            if (editUser.password) patch.passwordProfile = {password: editUser.password};
            if ((editUser.accountEnabled ?? true) !== (user.accountEnabled ?? true)) {
                patch.accountEnabled = editUser.accountEnabled;
            }
            if (Object.keys(patch).length) {
                const {error} = await updateUser(serverUrl, user.id!, patch);
                if (error) throw error;
            }

            if (user.drive?.id && (user.drive?.quota?.total ?? 0) !== editUser.quotaTotal) {
                const {error} = await updateDrive(serverUrl, user.drive.id, {quota: {total: editUser.quotaTotal}});
                if (error) throw error;
            }

            if (!sameIds((user.memberOf as Group[] | undefined) ?? [], editUser.memberOf)) {
                const before = (user.memberOf as Group[] | undefined) ?? [];
                const after = editUser.memberOf;
                const toAdd = after.filter((g) => !before.some((b) => b.id === g.id));
                const toRemove = before.filter((g) => !after.some((a) => a.id === g.id));
                const results = await Promise.all([
                    ...toAdd.map((g) => addGroupMember(serverUrl, g.id!, user.id!)),
                    ...toRemove.map((g) => removeGroupMember(serverUrl, g.id!, user.id!)),
                ]);
                const failed = results.find((r) => r.error);
                if (failed) throw failed.error;
            }

            const newRoleId = editUser.appRoleAssignments?.[0]?.appRoleId;
            const oldRoleId = (user.appRoleAssignments?.[0] as {appRoleId?: string} | undefined)?.appRoleId;
            if (newRoleId && newRoleId !== oldRoleId) {
                const {error} = await assignUserRole(serverUrl, user.id!, newRoleId, applicationId);
                if (error) throw error;
            }

            const {user: updated, error: fetchError} = await fetchUserById(serverUrl, user.id!);
            if (fetchError || !updated) throw fetchError ?? new Error('Failed to load the user');
            onSaved(updated as unknown as User);
        } catch (error) {
            onError(error);
        } finally {
            setSaving(false);
        }
    }

    return (
        <GtkBox className='gap-4'>
            <UserInfoBox user={user} />

            <AdwPreferencesGroup title='Account'>
                <AdwEntryRow
                    title='User name'
                    testID='username'
                    value={editUser.onPremisesSamAccountName}
                    onChangeText={(v) => setEditUser((p) => ({...p, onPremisesSamAccountName: v}))}
                    error={errors.userName}
                />
                <AdwEntryRow
                    title='First and last name'
                    testID='display name'
                    value={editUser.displayName}
                    onChangeText={(v) => setEditUser((p) => ({...p, displayName: v}))}
                    error={errors.displayName}
                />
                <AdwEntryRow
                    title='Email'
                    testID='Email'
                    value={editUser.mail}
                    onChangeText={(v) => setEditUser((p) => ({...p, mail: v}))}
                    error={errors.mail}
                />
                <AdwEntryRow
                    title='Password'
                    value={editUser.password}
                    onChangeText={(v) => setEditUser((p) => ({...p, password: v}))}
                    placeholder='●●●●●●●●'
                    secureTextEntry
                />
            </AdwPreferencesGroup>

            <AdwPreferencesGroup title='Access'>
                <AdwComboRow
                    title='Role'
                    testID='Role'
                    options={roles.map((role) => ({id: role.id, label: role.displayName}))}
                    selectedId={editUser.appRoleAssignments?.[0]?.appRoleId}
                    onSelect={(id) => setEditUser((p) => ({...p, appRoleAssignments: [{appRoleId: id}]}))}
                />
                <AdwSwitchRow
                    title='Login allowed'
                    subtitle='Turn off to stop this account signing in'
                    value={editUser.accountEnabled ?? true}
                    disabled={isLoginDisabled}
                    onValueChange={(accountEnabled) => setEditUser((p) => ({...p, accountEnabled}))}
                />
                {user.drive?.id ? (
                    <GtkBox className='p-2'>
                        <QuotaSelect
                            totalQuota={editUser.quotaTotal}
                            onSelectedOptionChange={(option) => setEditUser((p) => ({...p, quotaTotal: option.value}))}
                        />
                    </GtkBox>
                ) : null}
            </AdwPreferencesGroup>

            <AdwPreferencesGroup title='Groups'>
                <GtkBox className='p-2'>
                    <GroupSelect
                        selectedGroups={editUser.memberOf}
                        groupOptions={groupOptions.concat(editUser.memberOf)}
                        onSelectedOptionChange={(next) => setEditUser((p) => ({...p, memberOf: next}))}
                    />
                </GtkBox>
            </AdwPreferencesGroup>

            <CompareSaveDialog
                unsavedChanges={dirty}
                confirmButtonDisabled={saving}
                confirmTestID='Save'
                onRevert={revert}
                onConfirm={save}
            />
        </GtkBox>
    );
}
