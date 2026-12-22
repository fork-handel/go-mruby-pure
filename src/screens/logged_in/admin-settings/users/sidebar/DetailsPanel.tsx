import type {User} from '@plaatfm/core/client/rest/types';
import {roleDisplayName, type Role} from '@/screens/logged_in/admin-settings/users/UsersList';
import AdwActionRow from '@plaatfm/ui/AdwActionRow';
import AdwPreferencesGroup from '@plaatfm/ui/AdwPreferencesGroup';
import AdwStatusPage from '@plaatfm/ui/AdwStatusPage';
import UserInfoBox from '@/screens/logged_in/admin-settings/users/sidebar/UserInfoBox';
import GtkBox from '@plaatfm/ui/GtkBox';
import GtkLabel from '@plaatfm/ui/GtkLabel';
import {cn} from '@plaatfm/ui/cn';

function Property({label, value}: {label: string; value: string}) {
    return (
        <AdwActionRow
            title={label}
            suffix={
                <GtkLabel numberOfLines={2} className={cn('max-w-[180px] text-right')}>
                    {value}
                </GtkLabel>
            }
        />
    );
}

/**
 * DetailsPanel.vue as an AdwPreferencesGroup of rows. The panel's content
 * depends on the whole selection (single vs. multiple), not one resource, so
 * it takes `users`/`user` rather than a generic `resource`.
 *
 * Quota is dropped, same as sidebar/EditPanel.tsx: it needs the drive/spaces
 * store this port doesn't carry over.
 */
export default function DetailsPanel({
    users,
    roles,
    user,
    showLogin = true,
}: {
    users: User[];
    roles: Role[];
    user?: User;
    /** Mirrors `!graphUsersEditLoginAllowedDisabled`. */
    showLogin?: boolean;
}) {
    if (users.length === 0) {
        return <AdwStatusPage icon='user' title='Select a user to view details' />;
    }

    if (users.length > 1) {
        return <AdwStatusPage icon='users' title={`${users.length} users selected`} />;
    }

    if (!user) return null;

    return (
        <GtkBox className={cn('gap-4')}>
            <UserInfoBox user={user} />

            <AdwPreferencesGroup title='Account'>
                <Property label='User name' value={user.onPremisesSamAccountName ?? '-'} />
                <Property label='First and last name' value={user.displayName} />
                <Property label='Email' value={user.mail ?? '-'} />
                <Property label='Role' value={user.appRoleAssignments?.length ? roleDisplayName(user, roles) : '-'} />
                {showLogin ? (
                    <Property label='Login' value={user.accountEnabled === false ? 'Forbidden' : 'Allowed'} />
                ) : null}
            </AdwPreferencesGroup>

            <AdwPreferencesGroup title='Groups'>
                {user.memberOf?.length ? (
                    [...(user.memberOf as Array<{id?: string; displayName?: string}>)]
                        .sort((a, b) => (a.displayName ?? '').localeCompare(b.displayName ?? ''))
                        .map((group) => (
                            <AdwActionRow key={group.id ?? group.displayName} title={group.displayName ?? ''} />
                        ))
                ) : (
                    <AdwActionRow title='No groups' />
                )}
            </AdwPreferencesGroup>
        </GtkBox>
    );
}
