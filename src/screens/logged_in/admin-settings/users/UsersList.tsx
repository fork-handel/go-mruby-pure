import type {User} from '@plaatfm/core/client/rest/types';
import AdwAvatar from '@plaatfm/ui/AdwAvatar';
import GtkBox from '@plaatfm/ui/GtkBox';
import GtkButton from '@plaatfm/ui/GtkButton';
import GtkColumnView, {type GtkColumn} from '@plaatfm/ui/GtkColumnView';
import GtkColumnViewRow from '@plaatfm/ui/GtkColumnViewRow';
import GtkImage from '@plaatfm/ui/GtkImage';
import GtkLabel from '@plaatfm/ui/GtkLabel';
import {cn} from '@plaatfm/ui/cn';

/** A role assignable to users, as exposed by `/v1.0/applications` app roles. */
export type Role = {id: string; displayName: string};

const COLUMNS: GtkColumn[] = [
    {key: 'name', label: 'User name', className: 'min-w-0 flex-1'},
    {key: 'mail', label: 'Email', className: 'hidden w-40 sm:flex'},
    {key: 'role', label: 'Role', className: 'hidden w-28 md:flex'},
    {key: 'login', label: 'Login', className: 'hidden w-24 lg:flex'},
];

export function roleDisplayName(user: User, roles: Role[]) {
    const assignedRoleId = user.appRoleAssignments?.[0]?.appRoleId;
    if (!assignedRoleId) return '-';
    return roles.find((role) => role.id === assignedRoleId)?.displayName ?? '-';
}

/**
 * UsersList.vue on the same table the files app uses -- GtkColumnView and
 * GtkColumnViewRow. The selection's actions are not here: they are the
 * bottom action bar, as BatchActions is for files.
 */
export default function UsersList({
    users,
    roles,
    selectedIds,
    showLogin = true,
    onToggleSelect,
    onToggleAll,
    onShowDetails,
    onEdit,
    onOpenContextActions,
}: {
    users: User[];
    roles: Role[];
    selectedIds: string[];
    /** Mirrors `!graphUsersEditLoginAllowedDisabled` — hide the Login column when the capability forbids editing it. */
    showLogin?: boolean;
    onToggleSelect: (user: User) => void;
    onToggleAll: () => void;
    onShowDetails: (user: User) => void;
    onEdit: (user: User) => void;
    onOpenContextActions: (user: User) => void;
}) {
    return (
        <GtkColumnView
            columns={showLogin ? COLUMNS : COLUMNS.filter((column) => column.key !== 'login')}
            data={users}
            keyExtractor={(item) => item.id ?? ''}
            selectable
            allSelected={users.length > 0 && selectedIds.length === users.length}
            someSelected={selectedIds.length > 0}
            onToggleAll={onToggleAll}
            empty='No users found.'
            renderRow={(item) => (
                <GtkColumnViewRow
                    testID={item.onPremisesSamAccountName ?? item.displayName}
                    selected={selectedIds.includes(item.id ?? '')}
                    selectable
                    selectLabel={`Select ${item.displayName}`}
                    onPress={() => onShowDetails(item)}
                    onLongPress={() => onOpenContextActions(item)}
                    onToggleSelect={() => onToggleSelect(item)}
                >
                    <GtkBox className={cn('min-w-0 flex-1 flex-row items-center gap-2')}>
                        <AdwAvatar name={item.displayName} size={32} />
                        <GtkLabel numberOfLines={1} className={cn('min-w-0 flex-1')}>
                            {item.onPremisesSamAccountName ?? item.displayName}
                        </GtkLabel>
                    </GtkBox>

                    <GtkLabel testID={item.mail ?? '-'} numberOfLines={1} className={cn('hidden w-40 sm:flex')}>
                        {item.mail ?? '-'}
                    </GtkLabel>

                    <GtkLabel
                        testID={roleDisplayName(item, roles)}
                        numberOfLines={1}
                        className={cn('hidden w-28 md:flex')}
                    >
                        {roleDisplayName(item, roles)}
                    </GtkLabel>

                    {showLogin ? (
                        <GtkLabel
                            testID={item.accountEnabled === false ? 'Forbidden' : 'Allowed'}
                            className={cn('hidden w-24 lg:flex')}
                        >
                            {item.accountEnabled === false ? 'Forbidden' : 'Allowed'}
                        </GtkLabel>
                    ) : null}

                    <GtkBox className={cn('w-16 flex-row justify-end gap-1')}>
                        <GtkButton
                            testID='Edit'
                            accessibilityRole='button'
                            accessibilityLabel='Edit'
                            onPress={() => onEdit(item)}
                            className={cn('p-1')}
                        >
                            <GtkImage name='pencil' size={15} className={cn('')} />
                        </GtkButton>
                        <GtkButton
                            accessibilityRole='button'
                            testID={`More actions ${item.onPremisesSamAccountName ?? item.displayName}`}
                            accessibilityLabel={`More actions ${item.onPremisesSamAccountName ?? item.displayName}`}
                            onPress={() => onOpenContextActions(item)}
                            className={cn('p-1')}
                        >
                            <GtkImage name='ellipsis' size={15} className={cn('')} />
                        </GtkButton>
                    </GtkBox>
                </GtkColumnViewRow>
            )}
        />
    );
}
