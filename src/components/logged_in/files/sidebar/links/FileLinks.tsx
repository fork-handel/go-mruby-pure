import AdwStatusPage from '@plaatfm/ui/AdwStatusPage';
import {showAlert} from '@/store/dialogs_store';
import {useEffect} from 'react';
import {withDatabase, withObservables} from '@nozbe/watermelondb/react';
import {useIsFocused} from 'expo-router';
import {createLinkFlow} from '@/components/logged_in/files/sidebar/links/CreateLinkFlow';
import ListItem from '@/components/logged_in/files/sidebar/links/ListItem';
import {isLinkPermission} from '@/api/rest/shares';
import GtkBox from '@plaatfm/ui/GtkBox';
import GtkLabel from '@plaatfm/ui/GtkLabel';
import GtkButton from '@plaatfm/ui/GtkButton';
import {useServerUrl} from '@/context/server';
import {
    createLink as createLinkAction,
    deletePermission,
    fetchPermissions,
    updatePermission,
} from '@/commands/remote/share';
import {observeSharesForDrive, observeSharesForResource, shareToPermission} from '@/queries/servers/share';

import type {Database} from '@nozbe/watermelondb';
import type ShareModel from '@/database/models/server/share';

/**
 * web-app-files/src/components/SideBar/Shares/FileLinks.vue: "Public links"
 * section — an "Add link" button and the list of link permissions. Dropped
 * versus web: the direct/indirect split and the >3-links "Show more" collapse
 * (Permission carries no `indirect` field to split on). "Add link" opens
 * CreateLinkModal.tsx (CreateLinkFlow.tsx) for the type/password/expiry
 * picker; changing the type after creation still has no endpoint — see
 * links/EditDropdown.tsx.
 */
function FileLinksInner({
    shareModels,
    driveId,
    itemId,
    canCreateLinks = false,
}: {
    shareModels: ShareModel[];
    driveId: string;
    itemId?: string;
    canCreateLinks?: boolean;
}) {
    const serverUrl = useServerUrl();

    const focused = useIsFocused();

    // Sync trigger only: fetchPermissions writes the Share rows this list
    // observes; create/update/delete actions below sync their own writes.
    useEffect(() => {
        if (focused) void fetchPermissions(serverUrl, driveId, itemId);
    }, [serverUrl, driveId, itemId, focused]);

    const permissions = shareModels.filter((s) => (itemId ? true : !s.resourceId)).map(shareToPermission);
    const links = permissions.filter(isLinkPermission);

    async function handleCreateLink(options: {
        type: any;
        displayName?: string;
        password?: string;
        expirationDateTime?: string;
    }) {
        await createLinkAction(serverUrl, driveId, itemId, options);
    }

    async function handleUpdate(id: string, patch: Record<string, any>) {
        await updatePermission(serverUrl, driveId, itemId, id, patch);
    }

    async function handleRemove(id: string) {
        await deletePermission(serverUrl, driveId, itemId, id);
    }

    // react-native-web's Alert.alert is a no-op stub (see FileShares.tsx):
    // confirm through the app's dialog system instead.
    async function deleteLinkConfirmation(id: string) {
        const response = await showAlert({
            heading: 'Delete link',
            body: 'Are you sure you want to delete this link? Recreating the same link again is not possible.',
            closeResponse: 'cancel',
            responses: [
                {id: 'cancel', label: 'Cancel'},
                {id: 'delete', label: 'Delete', appearance: 'destructive'},
            ],
        });
        if (response === 'delete') {
            await handleRemove(id);
        }
    }

    return (
        <GtkBox>
            <GtkBox className='flex-row items-center justify-between'>
                <GtkLabel className=''>Public links</GtkLabel>
                {canCreateLinks ? (
                    <GtkButton
                        testID='Add link'
                        accessibilityRole='button'
                        onPress={async () => {
                            const options = await createLinkFlow(1);
                            if (options) await handleCreateLink(options);
                        }}
                    >
                        <GtkLabel className=''>Add link</GtkLabel>
                    </GtkButton>
                ) : null}
            </GtkBox>

            {links.length === 0 ? (
                <AdwStatusPage icon='link' compact title='This item has no public link.' />
            ) : (
                <GtkBox className='mt-2 gap-2'>
                    {links.map((link) => {
                        const id = link.id ?? '';
                        return (
                            <ListItem
                                key={id}
                                permission={link}
                                driveId={driveId}
                                itemId={itemId}
                                isModifiable={canCreateLinks}
                                onExpirationChange={(expirationDateTime) => {
                                    void handleUpdate(id, {expirationDateTime});
                                }}
                                onTypeChange={(type) => {
                                    void handleUpdate(id, {link: {type}});
                                }}
                                onDelete={() => deleteLinkConfirmation(id)}
                            />
                        );
                    })}
                </GtkBox>
            )}
        </GtkBox>
    );
}

const enhanceShares = withObservables(
    ['driveId', 'itemId'],
    ({database, driveId, itemId}: {database: Database; driveId: string; itemId?: string}) => ({
        shareModels: itemId ? observeSharesForResource(database, itemId) : observeSharesForDrive(database, driveId),
    }),
);

export default withDatabase(enhanceShares(FileLinksInner));
