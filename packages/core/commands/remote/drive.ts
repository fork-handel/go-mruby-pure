// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import DatabaseManager from '@plaatfm/core/database/manager';
import NetworkManager from '@plaatfm/core/managers/network_manager';
import {getDriveById, prepareDeleteDrive, queryAllDrives} from '@plaatfm/core/queries/servers/drive';
import {getFullErrorMessage} from '@plaatfm/core/utils/errors';
import {logDebug} from '@plaatfm/core/utils/log';

import type {Model} from '@nozbe/watermelondb';
import {isConflict} from '@plaatfm/core/client/error';
import {emojiToImage} from '@plaatfm/core/utils/emoji_image';
import {getFileClaims} from '@plaatfm/core/queries/servers/apps';
import {defaultAppFor} from '@plaatfm/core/utils/file_claims';
import {navigateToExtensionApp, navigateToFile} from '@plaatfm/core/utils/navigation';
import {invite} from '@plaatfm/core/commands/remote/share';
import {isProjectDrive, spaceSpecial} from '@plaatfm/core/client/rest/drives';
import {dedupeName} from '@plaatfm/core/upload/resolveConflicts';
import type {Drive} from '@plaatfm/core/client/rest/types';
import type {Resource} from '@plaatfm/core/client/rest/webdav';


export type SpaceMemberInvite = {id: string; displayName: string; shareType: 'user' | 'group'; roleId: string};

export const fetchDrives = async (serverUrl: string, fetchOnly = false) => {
    try {
        const client = NetworkManager.getClient(serverUrl);
        const {operator, database} = DatabaseManager.getServerDatabaseAndOperator(serverUrl);
        const drives = await client.getDrives();
        if (!fetchOnly) {
            // The server's drive list is authoritative: a cached row it no
            // longer reports was revoked (membership removed, drive
            // deleted) — prune it, or the spaces list keeps showing a
            // space the user no longer belongs to forever (upsert-only
            // never removed it). Same diff-and-batch shape as
            // fetchSharedWithMe; runs even for an empty list.
            const serverIds = new Set(drives.map((drive) => drive.id));
            const existing = await queryAllDrives(database).fetch();
            const models: Model[] = [];

            if (drives.length) {
                const prepared = await operator.handleDrives({
                    drives: drives as unknown as Record<string, any>[],
                    prepareRecordsOnly: true,
                });
                models.push(...prepared);
            }

            for (const record of existing) {
                if (!serverIds.has(record.id)) {
                    models.push(...(await prepareDeleteDrive(record)));
                }
            }

            if (models.length) {
                await operator.batchRecords(models, 'fetchDrives');
            }
        }
        return {drives};
    } catch (error) {
        logDebug('error on fetchDrives', getFullErrorMessage(error));
        return {error};
    }
};

export const fetchAllDrives = async (serverUrl: string, fetchOnly = false) => {
    try {
        const client = NetworkManager.getClient(serverUrl);
        const {operator, database} = DatabaseManager.getServerDatabaseAndOperator(serverUrl);
        const drives = await client.getAllDrives();
        if (!fetchOnly) {
            const serverIds = new Set(drives.map((drive) => drive.id));
            const existing = await queryAllDrives(database).fetch();
            const models: Model[] = [];

            if (drives.length) {
                const prepared = await operator.handleDrives({
                    drives: drives as unknown as Record<string, any>[],
                    prepareRecordsOnly: true,
                });
                models.push(...prepared);
            }

            for (const record of existing) {
                if (!serverIds.has(record.id)) {
                    models.push(...(await prepareDeleteDrive(record)));
                }
            }

            if (models.length) {
                await operator.batchRecords(models, 'fetchAllDrives');
            }
        }
        return {drives};
    } catch (error) {
        logDebug('error on fetchAllDrives', getFullErrorMessage(error));
        return {error};
    }
};

export const fetchDriveById = async (serverUrl: string, driveId: string, fetchOnly = false) => {
    try {
        const client = NetworkManager.getClient(serverUrl);
        const {operator} = DatabaseManager.getServerDatabaseAndOperator(serverUrl);
        const drive = await client.getDrive(driveId);
        if (!fetchOnly && drive) {
            await operator.handleDrives({drives: [drive as unknown as Record<string, any>], prepareRecordsOnly: false});
        }
        return {drive};
    } catch (error) {
        logDebug('error on fetchDriveById', getFullErrorMessage(error));
        return {error};
    }
};

export const createDrive = async (
    serverUrl: string,
    data: {name: string; quota?: {total?: number}; description?: string},
) => {
    try {
        const client = NetworkManager.getClient(serverUrl);
        const {operator} = DatabaseManager.getServerDatabaseAndOperator(serverUrl);
        const drive = await client.createDrive(data);
        if (drive) {
            await operator.handleDrives({drives: [drive as unknown as Record<string, any>], prepareRecordsOnly: false});
        }
        return {drive};
    } catch (error) {
        logDebug('error on createDrive', getFullErrorMessage(error));
        return {error};
    }
};

export const updateDrive = async (serverUrl: string, driveId: string, data: Record<string, any>) => {
    try {
        const client = NetworkManager.getClient(serverUrl);
        const {operator} = DatabaseManager.getServerDatabaseAndOperator(serverUrl);
        const drive = await client.updateDrive(driveId, data);
        if (drive) {
            await operator.handleDrives({drives: [drive as unknown as Record<string, any>], prepareRecordsOnly: false});
        }
        return {drive};
    } catch (error) {
        logDebug('error on updateDrive', getFullErrorMessage(error));
        return {error};
    }
};

export const disableDrive = async (serverUrl: string, driveId: string) => {
    try {
        const client = NetworkManager.getClient(serverUrl);
        const {database} = DatabaseManager.getServerDatabaseAndOperator(serverUrl);
        await client.disableDrive(driveId);
        const drive = await getDriveById(database, driveId);
        if (drive) {
            await database.write(async () => {
                await drive.update((d: any) => {
                    d.rootDeletedState = 'trashed';
                });
            });
        }
        return {drive};
    } catch (error) {
        logDebug('error on disableDrive', getFullErrorMessage(error));
        return {error};
    }
};

export const deleteDrive = async (serverUrl: string, driveId: string) => {
    try {
        const client = NetworkManager.getClient(serverUrl);
        const {database, operator} = DatabaseManager.getServerDatabaseAndOperator(serverUrl);
        await client.deleteDrive(driveId);
        const drive = await getDriveById(database, driveId);
        if (drive) {
            await operator.batchRecords(await prepareDeleteDrive(drive), 'deleteDrive');
        }
        return {drive};
    } catch (error) {
        logDebug('error on deleteDrive', getFullErrorMessage(error));
        return {error};
    }
};

export const restoreDrive = async (serverUrl: string, driveId: string, name: string) => {
    try {
        const client = NetworkManager.getClient(serverUrl);
        const {operator} = DatabaseManager.getServerDatabaseAndOperator(serverUrl);
        const drive = await client.restoreDrive(driveId, name);
        if (drive) {
            await operator.handleDrives({drives: [drive as unknown as Record<string, any>], prepareRecordsOnly: false});
        }
        return {drive};
    } catch (error) {
        logDebug('error on restoreDrive', getFullErrorMessage(error));
        return {error};
    }
};

const SPACE_FOLDER = '.space';

export const createDriveFromResources = async (
    serverUrl: string,
    sourceDriveId: string,
    resources: Resource[],
    name: string,
) => {
    try {
        const client = NetworkManager.getClient(serverUrl);
        // A single folder is copied by its contents; resolve them before creating anything,
        // so a failed listing leaves no orphan space.
        let toCopy = resources;
        if (toCopy.length === 1 && toCopy[0].type === 'folder') {
            toCopy = (await client.list(sourceDriveId, toCopy[0].path)).children;
        }
        const {operator} = DatabaseManager.getServerDatabaseAndOperator(serverUrl);
        const created = await client.createDrive({name});
        await operator.handleDrives({drives: [created as unknown as Record<string, any>], prepareRecordsOnly: false});
        const results = await Promise.allSettled(
            toCopy.map((r) => client.copyCrossDrive(sourceDriveId, r.path, created.id!, `/${r.name}`)),
        );
        const errors = results.filter((r) => r.status === 'rejected').map((r) => (r as PromiseRejectedResult).reason);
        await fetchDrives(serverUrl);
        return {drive: created, errors};
    } catch (error) {
        logDebug('error on createDriveFromResources', getFullErrorMessage(error));
        return {error};
    }
};

export const duplicateDrive = async (serverUrl: string, source: Drive) => {
    try {
        const client = NetworkManager.getClient(serverUrl);
        const {operator} = DatabaseManager.getServerDatabaseAndOperator(serverUrl);
        const projectSpaces = (await client.getDrives()).filter(isProjectDrive);
        const name = dedupeName(source.name ?? '', new Set(projectSpaces.map((s) => s.name)));
        const duplicated = await client.createDrive({
            name,
            description: source.description,
            quota: source.quota?.total !== undefined ? {total: source.quota.total} : undefined,
        });
        await operator.handleDrives({
            drives: [duplicated as unknown as Record<string, any>],
            prepareRecordsOnly: false,
        });
        const duplicatedId = duplicated.id;
        if (!duplicatedId) throw new Error('The server did not return the new space.');

        // A child that fails to copy does not undo the new space; it is reported.
        const {children} = await client.list(source.id!, '/');
        const errors: unknown[] = [];
        for (const child of children) {
            try {
                await client.copyCrossDrive(source.id!, child.path, duplicatedId, child.path);
            } catch (e) {
                logDebug('error on duplicateDrive', getFullErrorMessage(e));
                errors.push(e);
            }
        }

        // The `.space` folder was copied with the rest, so re-point the readme/image
        // references at the same paths in the copy.
        const specials = (source.special ?? []).filter((s) => s.specialFolder?.name && s.id);
        if (specials.length) {
            const {children: spaceChildren} = await client.list(source.id!, SPACE_FOLDER).catch(() => ({
                children: [] as Resource[],
            }));
            const byId = new Map(spaceChildren.map((child) => [child.id, child]));
            const special: {specialFolder: {name: 'image' | 'readme'}; id: string}[] = [];
            for (const entry of specials) {
                const sourcePath = byId.get(entry.id!)?.path;
                if (!sourcePath) continue;
                const stat = await client.stat(duplicatedId, sourcePath).catch(() => undefined);
                if (stat?.id) special.push({specialFolder: {name: entry.specialFolder!.name!}, id: stat.id});
            }
            if (special.length) await client.updateDrive(duplicatedId, {special});
        }
        await fetchDrives(serverUrl);
        return {drive: duplicated, name, errors};
    } catch (error) {
        logDebug('error on duplicateDrive', getFullErrorMessage(error));
        return {error};
    }
};

/** The `.space` folder holds a project space's readme and image. A conflict on MKCOL just means it exists. */
const ensureMetaFolder = async (client: ReturnType<typeof NetworkManager.getClient>, driveId: string) => {
    try {
        await client.mkcol(driveId, `/${SPACE_FOLDER}`);
    } catch (error) {
        logDebug('error on ensureMetaFolder', getFullErrorMessage(error));
        if (!isConflict(error)) throw error;
    }
};

/** useCreateSpace.setSpaceReadme: writes `.space/readme.md`, then points the drive's readme special folder at it. */
export const setSpaceReadme = async (serverUrl: string, driveId: string, content: string) => {
    try {
        const client = NetworkManager.getClient(serverUrl);
        await ensureMetaFolder(client, driveId);
        await client.putFile(driveId, `/${SPACE_FOLDER}/readme.md`, content, 'text/markdown', {overwrite: true});
        const readme = await client.stat(driveId, `/${SPACE_FOLDER}/readme.md`);
        await client.updateDrive(driveId, {special: [{specialFolder: {name: 'readme'}, id: readme.id}]});
        await fetchDrives(serverUrl);
        return {readme};
    } catch (error) {
        logDebug('error on setSpaceReadme', getFullErrorMessage(error));
        return {error};
    }
};

/**
 * useSpaceActionsEditReadmeContent: opens the space's readme in the app that claims it. A space
 * without one gets an empty `.space/readme.md` first; one that exists is never overwritten.
 */
export const editSpaceReadme = async (serverUrl: string, driveId: string, driveAlias: string) => {
    try {
        const client = NetworkManager.getClient(serverUrl);
        let readme: Resource | undefined;
        try {
            readme = await client.stat(driveId, `/${SPACE_FOLDER}/readme.md`);
        } catch (error) {
            logDebug('error on editSpaceReadme', getFullErrorMessage(error));
            const status = (error as {statusCode?: number; status?: number}) ?? {};
            if (status.statusCode !== 404 && status.status !== 404) throw error;
        }
        if (!readme) {
            const created = await setSpaceReadme(serverUrl, driveId, '');
            if ('error' in created) throw created.error;
            readme = created.readme;
        }
        const claim = defaultAppFor(await getFileClaims(DatabaseManager.getServerDatabaseAndOperator(serverUrl).database), readme);
        if (!claim?.routeName) throw new Error('No app opens the space description');
        // Editing the description: the editor, like any other file's default open.
        if (claim.routeName === 'preview') navigateToFile(driveAlias, readme);
        else navigateToExtensionApp(claim.routeName, driveAlias, readme.path);
        return {readme};
    } catch (error) {
        logDebug('error on editSpaceReadme', getFullErrorMessage(error));
        return {error};
    }
};

/** useCreateSpace.setSpaceImage: writes `.space/image.png`, then points the drive's image special folder at it. */
export const setSpaceImage = async (serverUrl: string, driveId: string, content: BodyInit) => {
    try {
        const client = NetworkManager.getClient(serverUrl);
        await ensureMetaFolder(client, driveId);
        await client.putFile(driveId, `/${SPACE_FOLDER}/image.png`, content, 'application/offset+octet-stream', {
            overwrite: true,
        });
        const image = await client.stat(driveId, `/${SPACE_FOLDER}/image.png`);
        await client.updateDrive(driveId, {special: [{specialFolder: {name: 'image'}, id: image.id}]});
        await fetchDrives(serverUrl);
        return {image};
    } catch (error) {
        logDebug('error on setSpaceImage', getFullErrorMessage(error));
        return {error};
    }
};

/** useSpaceActionsSetIcon: renders the emoji at the image's 16:9 ratio and sets it as the space image. */
export const setSpaceIcon = async (serverUrl: string, driveId: string, emoji: string) => {
    try {
        return setSpaceImage(serverUrl, driveId, await emojiToImage(emoji));
    } catch (error) {
        logDebug('error on setSpaceIcon', getFullErrorMessage(error));
        return {error};
    }
};

/** useSpaceActionsDeleteImage: removes `.space/image.png` and clears the drive's image special folder. */
export const deleteSpaceImage = async (serverUrl: string, driveId: string) => {
    try {
        const client = NetworkManager.getClient(serverUrl);
        await client.remove(driveId, `/${SPACE_FOLDER}/image.png`);
        await client.updateDrive(driveId, {special: [{specialFolder: {name: 'image'}, id: null}]});
        await fetchDrives(serverUrl);
        return {driveId};
    } catch (error) {
        logDebug('error on deleteSpaceImage', getFullErrorMessage(error));
        return {error};
    }
};

/** An image already in a drive, as a File, for the space image preview. */
export const fetchImageFile = async (serverUrl: string, driveId: string, path: string, name: string, mime: string) => {
    try {
        const client = NetworkManager.getClient(serverUrl);
        const {bytes} = await client.getBytes(driveId, path);
        return {file: new File([bytes], name, {type: mime})};
    } catch (error) {
        logDebug('error on fetchImageFile', getFullErrorMessage(error));
        return {error};
    }
};

/**
 * useCreateSpace.addNewSpace: creates the space, then applies the optional readme, image and members.
 * A space that exists is never rolled back because a later step failed; the failed steps are returned
 * so the caller can say which ones.
 */
export const addSpace = async (
    serverUrl: string,
    name: string,
    options: {
        subtitle?: string;
        quota?: number;
        description?: string;
        image?: BodyInit;
        members?: SpaceMemberInvite[];
    } = {},
) => {
    const created = await createDrive(serverUrl, {
        name,
        ...(options.subtitle && {description: options.subtitle}),
        ...(options.quota !== undefined && {quota: {total: options.quota}}),
    });
    if ('error' in created || !created.drive?.id) return created;

    const driveId = created.drive.id;
    const failures: string[] = [];
    if (options.description) {
        const result = await setSpaceReadme(serverUrl, driveId, options.description);
        if ('error' in result) failures.push('The description could not be saved.');
    }
    if (options.image) {
        const result = await setSpaceImage(serverUrl, driveId, options.image);
        if ('error' in result) failures.push('The image could not be uploaded.');
    }
    const failedMembers: string[] = [];
    for (const member of options.members ?? []) {
        const result = await invite(
            serverUrl,
            driveId,
            undefined,
            [{objectId: member.id, '@libre.graph.recipient.type': member.shareType}],
            [member.roleId],
        );
        if ('error' in result) failedMembers.push(member.displayName);
    }
    if (failedMembers.length) failures.push(`These members could not be added: ${failedMembers.join(', ')}.`);

    return {drive: created.drive, failures};
};
