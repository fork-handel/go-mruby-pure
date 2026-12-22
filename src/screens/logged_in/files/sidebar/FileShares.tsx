import {
    APP_FILES_SIDEBAR_SHARES_PANEL_SHARED_WITH_BOTTOM,
    APP_FILES_SIDEBAR_SHARES_PANEL_SHARED_WITH_TOP,
} from '@plaatfm/extension-system/extension-points';
import {useCallback, useEffect, useState} from 'react';
import {showAlert} from '@/store/dialogs_store';
import type {Resource} from '@/api/rest/webdav';
import {allows, GraphSharePermission} from '@/api/domain';
import type {UnifiedRoleDefinition} from '@/api/rest/types';
import type {Database} from '@nozbe/watermelondb';
import type ShareModel from '@/database/models/server/share';
import CollaboratorListItem from '@/components/logged_in/files/sidebar/collaborators/ListItem';
import InviteCollaboratorForm, {
    type Candidate,
} from '@/components/logged_in/files/sidebar/collaborators/invite/InviteCollaboratorForm';
import CustomComponentTarget from '@plaatfm/extension-system/CustomComponentTarget';
import AdwPreferencesGroup from '@plaatfm/ui/AdwPreferencesGroup';
import Pagination from '@/components/Pagination';
import GtkBox from '@plaatfm/ui/GtkBox';
import GtkLabel from '@plaatfm/ui/GtkLabel';
import {useServerUrl} from '@/context/server';
import {deletePermission, fetchPermissions, updatePermission} from '@/commands/remote/share';
import {withDatabase, withObservables} from '@nozbe/watermelondb/react';
import {fetchRoleDefinitions} from '@/commands/remote/role';
import {observeRoleDefinitions} from '@/queries/servers/role';
import {observeSharesForDrive, observeSharesForResource, shareToPermission} from '@/queries/servers/share';

/** FileShares.vue's `useLocalPagination({ items: collaborators, perPage: 10 })`. */
const PER_PAGE = 10;

/**
 * web-app-files/src/components/SideBar/Shares/FileShares.vue: the invite form
 * plus the "Shared with" list of user/group shares on a file or folder.
 * Dropped versus web: the indirect vs. direct sort and "shared via parent"
 * link, and the external-user styling — both need fields (`indirect`,
 * `resourceId`, `shareType`) that the graph permissions response does not
 * carry; upstream derives them from its ancestor-metadata store.
 */
function FileSharesInner({
    shareModels,
    roleDefinitions,
    driveId,
    itemId,
    isFolder = true,
    canShare = false,
    currentUserId,
    candidates,
    isSpaceShare = false,
    inviteLabel = 'Share with people',
    inviteSaveLabel = 'Share',
    heading = 'Shared with',
    resource,
    isLocked = false,
    filterTerm = '',
}: {
    shareModels: ShareModel[];
    roleDefinitions: UnifiedRoleDefinition[];
    driveId: string;
    itemId?: string;
    isFolder?: boolean;
    canShare?: boolean;
    currentUserId?: string;
    /** See InviteCollaboratorForm.tsx: no user/group search endpoint exists yet. */
    candidates: Candidate[];
    /** True for SpaceMembers.tsx, which renders this against the drive root. */
    isSpaceShare?: boolean;
    inviteLabel?: string;
    inviteSaveLabel?: string;
    heading?: string;
    /** Threaded to InviteCollaboratorForm's CopyPrivateLink. */
    resource?: Resource;
    /** FileShares.vue's `:is-locked="resource.locked"`. */
    isLocked?: boolean;
    /** SpaceMembers.vue's member filter box. */
    filterTerm?: string;
}) {
    const serverUrl = useServerUrl();
    // Shares and the role catalogue are observed from the database
    // (fetchPermissions below syncs the Share rows on mount/selection);
    // the allowed-roles set is transient — listPermissions returns it per
    // resource and no table stores it — so it alone still comes off the
    // fetch return.
    const [allowedRoles, setAllowedRoles] = useState<UnifiedRoleDefinition[] | undefined>(undefined);

    const load = useCallback(async () => {
        void fetchRoleDefinitions(serverUrl);
        const permRes = await fetchPermissions(serverUrl, driveId, itemId);
        // Upstream offers only the roles the server allows for THIS resource
        // (`allowedValues` from listPermissions, useLoadShares): the full
        // catalogue's default first role need not apply — inviting a space
        // member with a file role is refused ("role not applicable"). The
        // catalogue remains the fallback when the server sends no allowed set.
        const allowed = 'roles' in permRes ? permRes.roles : undefined;
        if (allowed?.length) {
            setAllowedRoles(allowed);
        }
    }, [serverUrl, driveId, itemId]);

    const permissions = shareModels.filter((s) => (itemId ? true : !s.resourceId)).map(shareToPermission);
    const roles = allowedRoles?.length ? allowedRoles : roleDefinitions;

    useEffect(() => {
        load();
    }, [load]);

    const term = filterTerm.trim().toLowerCase();
    const collaborators = permissions
        .filter((p) => !!p.grantedToV2)
        .filter((p) => {
            if (!term) return true;
            const grantee = p.grantedToV2?.user ?? p.grantedToV2?.group;
            return (grantee?.displayName ?? '').toLowerCase().includes(term);
        });

    // FileShares.vue's `useLocalPagination({ perPage: 10 })`.
    const [page, setPage] = useState(1);
    const pages = Math.max(1, Math.ceil(collaborators.length / PER_PAGE));
    const current = Math.min(page, pages);
    const shown = collaborators.slice((current - 1) * PER_PAGE, current * PER_PAGE);

    async function handleUpdateRole(id: string, patch: {roles?: string[]; expirationDateTime?: string | null}) {
        const res = await updatePermission(serverUrl, driveId, itemId, id, patch);
        if (!('error' in res)) await load();
    }

    async function handleRemove(id: string) {
        const res = await deletePermission(serverUrl, driveId, itemId, id);
        if (!('error' in res)) await load();
    }

    // react-native-web's Alert.alert is a no-op stub, so removal confirmation
    // goes through the app's dialog system (`showAlert`, the adw_alert_dialog
    // port) — the same replacement admin-settings routes already make.
    async function deleteShareConfirmation(id: string) {
        const response = await showAlert({
            heading: 'Remove share',
            body: 'Are you sure you want to remove this share?',
            closeResponse: 'cancel',
            responses: [
                {id: 'cancel', label: 'Cancel'},
                {id: 'remove', label: 'Remove', appearance: 'destructive'},
            ],
        });
        if (response === 'remove') {
            await handleRemove(id);
        }
    }

    return (
        <GtkBox className='gap-4'>
            {/* FileShares.vue's two slots around the "Shared with" list. */}
            <CustomComponentTarget extensionPoint={APP_FILES_SIDEBAR_SHARES_PANEL_SHARED_WITH_TOP} />

            {canShare ? (
                <InviteCollaboratorForm
                    driveId={driveId}
                    itemId={itemId}
                    candidates={candidates}
                    roles={roles}
                    label={inviteLabel}
                    saveButtonLabel={inviteSaveLabel}
                    resource={resource}
                    existingRecipientIds={collaborators
                        .map((c) => c.grantedToV2?.user?.id ?? c.grantedToV2?.group?.id)
                        .filter((id): id is string => !!id)}
                    onInvited={load}
                />
            ) : (
                <GtkLabel className=''>
                    {isFolder
                        ? "You don't have permission to share this folder."
                        : "You don't have permission to share this file."}
                </GtkLabel>
            )}

            {collaborators.length > 0 ? (
                <AdwPreferencesGroup title={heading}>
                    {shown.map((permission) => (
                        <CollaboratorListItem
                            key={permission.id}
                            permission={permission}
                            roles={roles}
                            modifiable={canShare && allows(permission, GraphSharePermission.updatePermissions)}
                            removable={canShare && allows(permission, GraphSharePermission.deletePermissions)}
                            isSpaceShare={isSpaceShare}
                            isLocked={isLocked}
                            isCurrentUser={
                                !!currentUserId &&
                                (permission.grantedToV2?.user?.id === currentUserId ||
                                    permission.grantedToV2?.group?.id === currentUserId)
                            }
                            onRoleChange={(role) => {
                                if (!permission.id || !role.id) return;
                                void handleUpdateRole(permission.id, {roles: [role.id]});
                            }}
                            onExpirationChange={(expirationDateTime) => {
                                if (!permission.id) return;
                                void handleUpdateRole(permission.id, {expirationDateTime});
                            }}
                            onRemove={() => {
                                if (!permission.id) return;
                                deleteShareConfirmation(permission.id);
                            }}
                        />
                    ))}
                </AdwPreferencesGroup>
            ) : null}

            <Pagination pages={pages} currentPage={current} onPageChange={setPage} />

            <CustomComponentTarget extensionPoint={APP_FILES_SIDEBAR_SHARES_PANEL_SHARED_WITH_BOTTOM} />
        </GtkBox>
    );
}

const enhanceShares = withObservables(
    ['driveId', 'itemId'],
    ({database, driveId, itemId}: {database: Database; driveId: string; itemId?: string}) => ({
        shareModels: itemId ? observeSharesForResource(database, itemId) : observeSharesForDrive(database, driveId),
        roleDefinitions: observeRoleDefinitions(database),
    }),
);

export default withDatabase(enhanceShares(FileSharesInner));
