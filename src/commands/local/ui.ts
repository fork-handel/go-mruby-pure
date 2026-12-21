// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import type {Resource} from '@/api/rest/webdav';
import {castResource} from '@/lib/cast/cast';
import {getActiveOwner, replaceSelection} from '@/store/selection_store';
import {openSideBar, openSideBarPanel} from '@/store/side_bar_store';
import {lockVault as lockVaultStore, unlockVault as unlockVaultStore} from '@/store/vault_store';
import {navigateToPath, navigateToTrash as navigateToTrashPath} from '@/utils/navigation';
import {logError} from '@/utils/log';

export async function showDetails(_serverUrl: string, resources: Resource[]) {
    try {
        replaceSelection(getActiveOwner(), resources);
        openSideBar();
        return {resources};
    } catch (error) {
        logError('showDetails', error);
        return {error};
    }
}

export async function showShares(_serverUrl: string, resources: Resource[]) {
    try {
        replaceSelection(getActiveOwner(), resources);
        openSideBarPanel('sharing');
        return {resources};
    } catch (error) {
        logError('showShares', error);
        return {error};
    }
}

export async function showMembers(_serverUrl: string) {
    try {
        openSideBarPanel('sharing');
        return {};
    } catch (error) {
        logError('showMembers', error);
        return {error};
    }
}

export async function copyLink(_serverUrl: string, url: string) {
    try {
        await navigator.clipboard?.writeText(url);
        return {url};
    } catch (error) {
        logError('copyLink', error);
        return {error};
    }
}

export async function cast(_serverUrl: string, resource: Resource) {
    try {
        await castResource(resource);
        return {resource};
    } catch (error) {
        logError('cast', error);
        return {error};
    }
}

export async function navigate(_serverUrl: string, pathname: string, params?: Record<string, unknown>, reset = false) {
    try {
        navigateToPath(pathname, params, reset);
        return {pathname};
    } catch (error) {
        logError('navigate', error);
        return {error};
    }
}

export async function navigateToTrash(_serverUrl: string, driveAlias?: string) {
    try {
        navigateToTrashPath(driveAlias);
        return {driveAlias};
    } catch (error) {
        logError('navigateToTrash', error);
        return {error};
    }
}

export async function lockVault(_serverUrl: string) {
    try {
        lockVaultStore();
        return {};
    } catch (error) {
        logError('lockVault', error);
        return {error};
    }
}

export async function unlockVault(_serverUrl: string, root: string, secret: string) {
    try {
        unlockVaultStore(root, secret);
        return {root};
    } catch (error) {
        logError('unlockVault', error);
        return {error};
    }
}
