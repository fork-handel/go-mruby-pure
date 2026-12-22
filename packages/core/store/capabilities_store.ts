import {BehaviorSubject} from 'rxjs';

import type {Capabilities, ServerVersion} from '@plaatfm/core/client/rest/ocs';

export type CapabilitiesState = {
    capabilities: Capabilities | null;
    version: ServerVersion | null;
};

/**
 * Category B (process-local): server feature flags / version, fetched once per
 * server session. Not persisted; per-server runtime state.
 *
 * Server-scoped, so it is keyed by `serverUrl` like
 * refs/mattermost-mobile/app/store/team_load_store.ts: a switch can never show
 * one server's capabilities for another, and no reset is needed.
 *
 * Read it in React through `useCapabilities(serverUrl)`
 * (src/hooks/capabilities.ts) and outside React through the getters below.
 */
const DEFAULT_STATE: CapabilitiesState = {
    capabilities: null,
    version: null,
};

const subjects: {[serverUrl: string]: BehaviorSubject<CapabilitiesState>} = {};

export const getCapabilitiesSubject = (serverUrl: string) => {
    if (!subjects[serverUrl]) {
        subjects[serverUrl] = new BehaviorSubject(DEFAULT_STATE);
    }
    return subjects[serverUrl];
};

export const getCapabilitiesState = (serverUrl: string) => getCapabilitiesSubject(serverUrl).value;

export function setCapabilitiesState(serverUrl: string, next: Partial<CapabilitiesState>) {
    const subject = getCapabilitiesSubject(serverUrl);
    const prev = subject.value;
    const merged = {...prev, ...next};
    if (merged.capabilities === prev.capabilities && merged.version === prev.version) {
        return;
    }
    subject.next(merged);
}

/** What the General admin page shows about the server it is talking to. */
export const serverEdition = (serverUrl: string) => getCapabilitiesState(serverUrl).version?.edition || 'Community';
export const serverVersion = (serverUrl: string) =>
    getCapabilitiesState(serverUrl).version?.productversion || getCapabilitiesState(serverUrl).version?.string || '—';

export const canTag = (serverUrl: string) => !!getCapabilitiesState(serverUrl).capabilities?.files?.tags;
export const canPermanentlyDelete = (serverUrl: string) =>
    !!getCapabilitiesState(serverUrl).capabilities?.files?.permanent_deletion;
export const canShare = (serverUrl: string) =>
    getCapabilitiesState(serverUrl).capabilities?.files_sharing?.api_enabled !== false;
export const canCreatePublicLinks = (serverUrl: string) =>
    !!getCapabilitiesState(serverUrl).capabilities?.files_sharing?.public?.enabled;
/** `files_sharing.can_rename`: whether a received share may be renamed. */
export const canRenameShares = (serverUrl: string) =>
    !!getCapabilitiesState(serverUrl).capabilities?.files_sharing?.can_rename;
export const hasProjectSpaces = (serverUrl: string) => !!getCapabilitiesState(serverUrl).capabilities?.spaces?.projects;

/** Gates VersionCheck.vue / VersionCheck.tsx — per-server, off by default. */
export const canCheckForUpdates = (serverUrl: string) =>
    !!getCapabilitiesState(serverUrl).capabilities?.core?.['check-for-updates'];

/** The archiver backs "download as zip"; without it, multi-select download is off. */
export const archiver = (serverUrl: string) =>
    getCapabilitiesState(serverUrl).capabilities?.files?.archivers?.find((a) => a.enabled && a.version);

/** The archiver's download endpoint, for actions/files.ts's downloadArchive. */
export const archiverUrl = (serverUrl: string) => archiver(serverUrl)?.archiver_url;

/** `files.tus_support`, read the way web's capability store reads it. */
const tus = (serverUrl: string) => getCapabilitiesState(serverUrl).capabilities?.files?.tus_support;
/** web's `isTusSupported`: a server that announces a chunk size takes tus. */
export const tusSupported = (serverUrl: string) => tusMaxChunkSize(serverUrl) > 0;
export const tusMaxChunkSize = (serverUrl: string) => tus(serverUrl)?.max_chunk_size ?? 0;
/** Proxies that swallow PATCH: send it as POST + X-HTTP-Method-Override. */
export const tusMethodOverride = (serverUrl: string) => !!tus(serverUrl)?.http_method_override;
/** `creation-with-upload` lets the creation POST carry the first chunk. */
export const tusCreationWithUpload = (serverUrl: string) =>
    !!tus(serverUrl)?.extension?.includes('creation-with-upload');
