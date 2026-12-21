import {Q} from '@nozbe/watermelondb';

import {MM_TABLES} from '@/constants/database';
import NetworkManager from '@/managers/network_manager';
import DatabaseManager from '@/database/manager';
import {errorMessage} from '@/api/error';
import {logError} from '@/utils/log';
import {prepareDeleteResource} from '@/queries/servers/resource';
import {parentPath} from '@/utils/path';
import {showErrorMessage} from '@/store/messages_store';
import type {ActionContext, FileAction} from '@/actions/types';
import {fetchResourcesByPath, fetchTrash} from '@/commands/remote/resource';
import type ResourceModel from '@/database/models/server/resource';

async function getActiveClient() {
    const serverUrl = await DatabaseManager.getActiveServerUrl();
    if (!serverUrl) {
        throw new Error('No active server');
    }
    return {client: NetworkManager.getClient(serverUrl), serverUrl};
}

function invalidateTrash(serverUrl: string, driveId: string) {
    return fetchTrash(serverUrl, driveId);
}

async function removeLocalResources(serverUrl: string, ids: string[]) {
    if (!ids.length) {
        return;
    }
    const {database, operator} = DatabaseManager.getServerDatabaseAndOperator(serverUrl);
    const records = await database
        .get<ResourceModel>(MM_TABLES.SERVER.RESOURCE)
        .query(Q.where('id', Q.oneOf(ids)))
        .fetch();
    if (!records.length) {
        return;
    }
    const models = (await Promise.all(records.map((record) => prepareDeleteResource(record)))).flat();
    await operator.batchRecords(models, 'trashRemoveLocalResources');
}

async function removeLocalTrashedDrive(serverUrl: string, driveId: string) {
    const {database, operator} = DatabaseManager.getServerDatabaseAndOperator(serverUrl);
    const records = await database
        .get<ResourceModel>(MM_TABLES.SERVER.RESOURCE)
        .query(Q.where('drive_id', driveId), Q.where('deleted_state', 'trashed'))
        .fetch();
    if (!records.length) {
        return;
    }
    const models = (await Promise.all(records.map((record) => prepareDeleteResource(record)))).flat();
    await operator.batchRecords(models, 'trashEmptyBin');
}

/**
 * Ports of web-app-files/src/components/Trash/TrashContextActions.vue's action
 * set for the Trash view: restore, delete permanently, empty trash. The web
 * component itself only wires navigateToTrash + emptyTrashBin (space-level
 * actions, see files.ts's "empty-trash-bin"); "restore" and "delete
 * permanently" are the per-item trash actions web builds from
 * useFileActionsRestore and useFileActionsDeleteResources elsewhere — ported
 * here directly against the per-server webdav client instead.
 */
// Restore, simplified like files.ts's port: no conflict-collision dialog,
// each item goes back to the path it was trashed from.
export const trashRestoreAction: FileAction = {
    id: 'trash-restore',
    label: 'Restore',
    icon: 'undo-2',
    priority: 10,
    isEnabled: (ctx) => ctx.resources.length > 0,
    run: async (ctx) => {
        try {
            const {client, serverUrl} = await getActiveClient();
            await Promise.all(ctx.resources.map((r) => client.restore(ctx.driveId, r.id, r.path)));
            // Drop the stale trashed DB rows; destination refetch repopulates them.
            await removeLocalResources(
                serverUrl,
                ctx.resources.map((r) => r.id),
            );
            await invalidateTrash(serverUrl, ctx.driveId);
            await Promise.all(
                [...new Set(ctx.resources.map((r) => parentPath(r.path)))].map((p) =>
                    fetchResourcesByPath(serverUrl, ctx.driveId, p),
                ),
            );
        } catch (e) {
            logError('Failed to restore', e);
            showErrorMessage({title: 'Failed to restore', desc: errorMessage(e)});
        }
    },
};

// Delete permanently: one DELETE per trashed item, addressed by id.
export const trashDeletePermanentlyAction: FileAction = {
    id: 'trash-delete-permanently',
    category: 'tertiary',
    destructive: true,
    label: 'Permanently delete',
    icon: 'trash-2',
    priority: 20,
    isEnabled: (ctx) => ctx.resources.length > 0,
    run: async (ctx) => {
        const count = ctx.resources.length;
        const ok = await ctx.confirm(
            count === 1
                ? `Permanently delete »${ctx.resources[0].name}«? This action cannot be undone.`
                : `Permanently delete ${count} items? This action cannot be undone.`,
        );
        if (!ok) return;
        try {
            const {client, serverUrl} = await getActiveClient();
            await Promise.all(
                ctx.resources.map((r) =>
                    client.doFetch(client.getDavUrl(client.joinPath('spaces', 'trash-bin', ctx.driveId, r.id)), {
                        method: 'delete',
                    } as any),
                ),
            );
            // The server delete already happened; drop the local trashed records so
            // the trash view updates even if the follow-up refetch fails.
            await removeLocalResources(
                serverUrl,
                ctx.resources.map((r) => r.id),
            );
            await invalidateTrash(serverUrl, ctx.driveId);
        } catch (e) {
            logError('Failed to permanently delete', e);
            showErrorMessage({title: 'Failed to permanently delete', desc: errorMessage(e)});
        }
    },
};

// Empty trash: clears the whole bin in one call.
export const trashEmptyAction: FileAction = {
    id: 'trash-empty',
    label: 'Empty trash bin',
    icon: 'trash-2',
    priority: 30,
    isEnabled: () => true,
    run: async (ctx) => {
        const ok = await ctx.confirm(
            "Are you sure you want to permanently delete the items in the trash bin? You can't undo this action.",
        );
        if (!ok) return;
        try {
            const {client, serverUrl} = await getActiveClient();
            await client.emptyTrash(ctx.driveId);
            await removeLocalTrashedDrive(serverUrl, ctx.driveId);
            await invalidateTrash(serverUrl, ctx.driveId);
        } catch (e) {
            logError('Failed to empty trash bin', e);
            showErrorMessage({title: 'Failed to empty trash bin', desc: errorMessage(e)});
        }
    },
};

export const TRASH_ACTIONS: FileAction[] = [trashRestoreAction, trashDeletePermanentlyAction, trashEmptyAction];
