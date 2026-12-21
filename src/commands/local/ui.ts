import type {Resource} from '@/api/rest/webdav';
import {replaceSelection, getActiveOwner} from '@/store/selection_store';
import {openSideBar, openSideBarPanel} from '@/store/side_bar_store';

export function showDetails(resources: Resource[]) {
    replaceSelection(getActiveOwner(), resources);
    openSideBar();
}

export function showShares(resources: Resource[]) {
    replaceSelection(getActiveOwner(), resources);
    openSideBarPanel('sharing');
}

export function showMembers() {
    openSideBarPanel('sharing');
}

export async function copyLink(url: string) {
    await navigator.clipboard?.writeText(url);
}
