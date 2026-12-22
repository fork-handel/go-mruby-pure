// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import DatabaseManager from '@plaatfm/core/database/manager';
import {castResource} from '@plaatfm/core/lib/cast/cast';
import {getActiveOwner, replaceSelection} from '@plaatfm/core/store/selection_store';
import {openSideBar, openSideBarPanel} from '@plaatfm/core/store/side_bar_store';
import {lockVault as lockVaultStore, unlockVault as unlockVaultStore} from '@plaatfm/core/store/vault_store';
import {navigateToPath} from '@plaatfm/core/utils/navigation';
import {logError} from '@plaatfm/core/utils/log';
import type {Resource} from '@plaatfm/core/client/rest/webdav';


export async function showDetails(serverUrl: string, resources: Resource[]) {
    try {
        DatabaseManager.getServerDatabaseAndOperator(serverUrl);
        replaceSelection(getActiveOwner(), resources);
        openSideBar();
        return {resources};
    } catch (error) {
        logError('showDetails', error);
        return {error};
    }
}

export async function showShares(serverUrl: string, resources: Resource[]) {
    try {
        DatabaseManager.getServerDatabaseAndOperator(serverUrl);
        replaceSelection(getActiveOwner(), resources);
        openSideBarPanel('sharing');
        return {resources};
    } catch (error) {
        logError('showShares', error);
        return {error};
    }
}

export async function showMembers(serverUrl: string) {
    try {
        DatabaseManager.getServerDatabaseAndOperator(serverUrl);
        openSideBarPanel('sharing');
        return {};
    } catch (error) {
        logError('showMembers', error);
        return {error};
    }
}

export async function copyLink(serverUrl: string, url: string) {
    try {
        DatabaseManager.getServerDatabaseAndOperator(serverUrl);
        await navigator.clipboard?.writeText(url);
        return {url};
    } catch (error) {
        logError('copyLink', error);
        return {error};
    }
}

export async function cast(serverUrl: string, resource: Resource) {
    try {
        DatabaseManager.getServerDatabaseAndOperator(serverUrl);
        await castResource(resource);
        return {resource};
    } catch (error) {
        logError('cast', error);
        return {error};
    }
}

export async function navigate(serverUrl: string, pathname: string, params?: Record<string, unknown>, reset = false) {
    try {
        DatabaseManager.getServerDatabaseAndOperator(serverUrl);
        navigateToPath(pathname, params, reset);
        return {pathname};
    } catch (error) {
        logError('navigate', error);
        return {error};
    }
}

export async function lockVault(serverUrl: string) {
    try {
        DatabaseManager.getServerDatabaseAndOperator(serverUrl);
        lockVaultStore();
        return {};
    } catch (error) {
        logError('lockVault', error);
        return {error};
    }
}

export async function unlockVault(serverUrl: string, root: string, secret: string) {
    try {
        DatabaseManager.getServerDatabaseAndOperator(serverUrl);
        unlockVaultStore(root, secret);
        return {root};
    } catch (error) {
        logError('unlockVault', error);
        return {error};
    }
}
