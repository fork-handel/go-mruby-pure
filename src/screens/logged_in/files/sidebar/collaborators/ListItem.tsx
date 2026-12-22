import type {Permission, ShareRole} from '@plaatfm/core/client/rest/types';
import ExpirationDateIndicator from '@/screens/logged_in/files/sidebar/shared/ExpirationDateIndicator';
import RoleDropdown from '@/screens/logged_in/files/sidebar/collaborators/RoleDropdown';
import EditDropdown from '@/screens/logged_in/files/sidebar/collaborators/EditDropdown';
import AdwActionRow from '@plaatfm/ui/AdwActionRow';
import AdwAvatar from '@plaatfm/ui/AdwAvatar';
import GtkBox from '@plaatfm/ui/GtkBox';
import GtkImage from '@plaatfm/ui/GtkImage';
import GtkLabel from '@plaatfm/ui/GtkLabel';
import {useServerUrl} from '@plaatfm/core/context/server';
import {getUserPhotoSource} from '@plaatfm/core/client/useWebdavSource';

/**
 * web-app-files/src/components/SideBar/Shares/Collaborators/ListItem.vue: one
 * row for a user or group share. Dropped versus web: the external-user
 * contextual helper and the "shared via parent" indicator — Permission
 * carries neither a shareType/remote flag nor indirect/ancestor info.
 */
export default function CollaboratorListItem({
    permission,
    roles,
    modifiable = false,
    removable = false,
    isSpaceShare = false,
    isCurrentUser = false,
    isLocked = false,
    onRoleChange,
    onExpirationChange,
    onRemove,
}: {
    permission: Permission;
    roles: ShareRole[];
    modifiable?: boolean;
    removable?: boolean;
    isSpaceShare?: boolean;
    isCurrentUser?: boolean;
    /** ListItem.vue's `isLocked`: a locked resource's shares cannot be edited. */
    isLocked?: boolean;
    onRoleChange?: (role: ShareRole) => void;
    onExpirationChange?: (expirationDateTime: string | null) => void;
    onRemove?: () => void;
}) {
    const serverUrl = useServerUrl();
    const grantee = permission.grantedToV2?.user ?? permission.grantedToV2?.group;
    const isGroup = !!permission.grantedToV2?.group;
    const displayName = grantee?.displayName ?? 'Unknown';
    const selectedRoleId = permission.roles?.[0];
    const editable = modifiable && !isLocked;

    // ListItem.vue's `accessDetails`.
    const accessDetails = [
        'Name',
        displayName,
        'Type',
        isGroup ? 'Group' : 'User',
        'Access expires',
        permission.expirationDateTime ? new Date(permission.expirationDateTime).toLocaleDateString() : 'no',
        ...(permission.createdDateTime ? ['Shared on', new Date(permission.createdDateTime).toLocaleDateString()] : []),
        ...(isSpaceShare ? [] : ['Invited by', permission.invitation?.invitedBy?.user?.displayName ?? '']),
    ];

    return (
        <AdwActionRow
            title={isCurrentUser ? `${displayName} (me)` : displayName}
            prefix={
                isGroup ? (
                    <GtkBox className='size-9 items-center justify-center'>
                        <GtkImage name='users' className='' />
                    </GtkBox>
                ) : (
                    <AdwAvatar
                        name={displayName}
                        size={36}
                        source={grantee?.id && serverUrl ? getUserPhotoSource(serverUrl, grantee.id) : undefined}
                    />
                )
            }
            subtitle={editable ? undefined : (roles.find((r) => r.id === selectedRoleId)?.displayName ?? '')}
            suffix={
                <GtkBox className='flex-row items-center gap-1'>
                    {editable ? (
                        <RoleDropdown
                            roles={roles}
                            selectedRoleId={selectedRoleId}
                            onChange={(role) => onRoleChange?.(role)}
                        />
                    ) : null}
                    {permission.expirationDateTime ? (
                        <ExpirationDateIndicator expirationDateTime={permission.expirationDateTime} />
                    ) : null}
                    <EditDropdown
                        expirationDateTime={permission.expirationDateTime}
                        canEdit={editable}
                        canRemove={removable && !isLocked}
                        accessDetails={accessDetails}
                        removeLabel={isSpaceShare ? 'Remove member' : 'Remove share'}
                        onExpirationChange={(date) => onExpirationChange?.(date)}
                        onRemove={() => onRemove?.()}
                    />
                </GtkBox>
            }
        />
    );
}
