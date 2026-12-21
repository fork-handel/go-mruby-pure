import {BehaviorSubject} from 'rxjs';

import type {Resource} from '@/api/rest/webdav';
import {isInsideVault} from '@plaatfm/extension-system/vault';

/**
 * Ported from web-pkg/src/apps/types.ts and
 * web-pkg/src/composables/piniaStores/apps.ts — OpenCloud's third
 * contribution surface, next to extension points and extensions.
 *
 * Each app declares an `appInfo`: its identity, and the file (or folder) types
 * it claims. Everything that asks "which app opens this?", "what can + New
 * create?", "which icon does this file type get?" reads this registry:
 * useFileActions.ts's editorActions/getDefaultAction/getAllOpenWithActions,
 * useFileActionsCreateNewFile.ts, and ResourceIcon.vue.
 *
 * Apps register at startup from src/extensions/index.ts; external preview
 * providers (Collabora, OnlyOffice, M365) register later, once /app/list
 * answers — see src/extensions/office.ts. That late arrival is why this is a
 * BehaviorSubject store (category B, process-local) and not a plain module constant.
 */
export type IconFillType = 'fill' | 'line' | 'none';

export type ApplicationFileExtension = {
    /** Filled in by registerFileExtension from the owning app's id. */
    app?: string;
    /** Claimed file extension, without the dot. Matched case-insensitively. */
    extension?: string;
    /** `folder` claims exist for icon mapping only (rclone-crypt's `.vault`). */
    type?: 'file' | 'folder';
    /**
     * Creates the file when this type is picked from + New, for types that need
     * server-side templating rather than an empty PUT (web-app-external's
     * useCreateFileHandler). Vue passes a SpaceResource; the port passes the
     * driveId, which is what src/api/webdav.ts takes.
     */
    createFileHandler?: (arg: {fileName: string; driveId: string; currentFolder: Resource}) => Promise<Resource>;
    /** Sorts this claim first when several apps claim the same type. */
    hasPriority?: boolean;
    label?: string | (() => string);
    name?: string;
    /** Overrides the app's icon in the file list, + New and Open with. */
    icon?: string;
    /** File-list only; ignored in the + New and Open with menus. */
    iconColor?: string;
    /** Open-with menu only; defaults to `line` there. */
    iconFillType?: IconFillType;
    /** Exact mime type, or a bare type ("image") matching any subtype. */
    mimeType?: string;
    /** Present = this type appears in the + New menu. */
    newFileMenu?: {menuTitle: () => string; defaultName?: () => string};
    /** Route segment under src/app/(logged_in)/ to open the file with. Absent = not openable. */
    routeName?: string;
    /** The app can open files the user may not download (permission letter X). */
    secureView?: boolean;
};

export type ApplicationInformation = {
    color?: string;
    id?: string;
    name?: string;
    icon?: string;
    /** @deprecated use iconFillType on the file extension instead */
    iconFillType?: IconFillType;
    /** @deprecated use iconColor on the file extension instead */
    iconColor?: string;
    img?: string;
    meta?: {fileSizeLimit?: number};
    extensions?: ApplicationFileExtension[];
    defaultExtension?: string;
    /**
     * Declared for parity with ApplicationInformation. This port has no gettext
     * runtime, so nothing reads it — labels are plain strings.
     */
    translations?: Record<string, Record<string, string | string[]>>;
};

/** web's AppConfigObject: whatever the server hands an app under `applicationConfig`. */
export type AppConfig = Record<string, unknown>;

export type AppsState = {
    apps: Record<string, ApplicationInformation>;
    fileExtensions: ApplicationFileExtension[];
    externalAppConfig: Record<string, AppConfig>;
};

const DEFAULT_STATE: AppsState = {apps: {}, fileExtensions: [], externalAppConfig: {}};

const subject = new BehaviorSubject<AppsState>(DEFAULT_STATE);

/** Read-only observation, mattermost's `observe()` half of a store's API. */
export const observeApps = () => subject.asObservable();

export const getAppsState = () => subject.value;

export const getAppInfo = (id: string | undefined) => (id ? subject.value.apps[id] : undefined);

function priorityExtensions(appId: string, externalAppConfig: Record<string, AppConfig>) {
    const configured = externalAppConfig[appId]?.priorityExtensions;
    return Array.isArray(configured) ? (configured as string[]) : [];
}

function withFileExtension(
    fileExtensions: ApplicationFileExtension[],
    appId: string,
    data: ApplicationFileExtension,
    externalAppConfig: Record<string, AppConfig>,
) {
    return [
        ...fileExtensions,
        {
            ...data,
            app: appId,
            hasPriority:
                data.hasPriority ||
                priorityExtensions(appId, externalAppConfig).includes(data.extension ?? '') ||
                false,
            secureView: data.secureView || false,
        },
    ];
}

/**
 * `useAppsStore().registerApp`. Re-registering the same id replaces the app
 * and all of its claims, so this survives Fast Refresh and the second
 * /app/list response.
 */
export function registerApp(info: ApplicationInformation) {
    if (!info.id) return;
    const id = info.id;
    const current = subject.value;
    let fileExtensions = current.fileExtensions.filter((e) => e.app !== id);
    const apps = {
        ...current.apps,
        [id]: {defaultExtension: '', icon: 'puzzle', name: info.name || id, ...info},
    };
    for (const extension of info.extensions ?? []) {
        fileExtensions = withFileExtension(fileExtensions, id, extension, current.externalAppConfig);
    }
    subject.next({...current, apps, fileExtensions});
}

/**
 * Claims that only exist once a server has answered -- the external preview providers
 * `/app/list` reports. The app must already have registered from its own
 * definition: this adds to it, it cannot conjure an app that nothing defined.
 */
export function setAppExtensions(appId: string, extensions: ApplicationFileExtension[]) {
    const current = subject.value;
    if (!current.apps[appId]) {
        console.warn(`[apps] no app "${appId}" to give ${extensions.length} claims to`);
        return;
    }
    let fileExtensions = current.fileExtensions.filter((e) => e.app !== appId);
    for (const extension of extensions) {
        fileExtensions = withFileExtension(fileExtensions, appId, extension, current.externalAppConfig);
    }
    subject.next({...current, fileExtensions});
}

export function loadExternalAppConfig(appId: string, config: AppConfig) {
    const current = subject.value;
    subject.next({
        ...current,
        externalAppConfig: {...current.externalAppConfig, [appId]: config},
    });
}

export function isAppEnabled(appId: string) {
    return appId in subject.value.apps;
}

/** The extension of `name`, lower-cased, without the dot — Resource.extension in web. */
export function extensionOf(name: string) {
    const dot = name.lastIndexOf('.');
    return dot > 0 ? name.slice(dot + 1).toLowerCase() : '';
}

/**
 * useFileActions.ts's editorActions `isVisible`, claim by claim. Extension
 * matching wins over mime matching (Vue tests `resource.extension &&
 * fileExtension.extension` first), and a bare mime type ("image") matches any
 * subtype.
 */
function claims(claim: ApplicationFileExtension, resource: Resource) {
    const extension = extensionOf(resource.name);
    if (extension && claim.extension) {
        if (extension !== claim.extension.toLowerCase()) return false;
    } else if (resource.mime && claim.mimeType) {
        const mime = resource.mime.toLowerCase();
        const claimed = claim.mimeType.toLowerCase();
        if (mime !== claimed && mime.split('/')[0] !== claimed) return false;
    } else {
        return false;
    }

    // DavPermission.SecureView — canDownload() in web-client is "no X letter".
    if (resource.permissions.includes('X') && !claim.secureView) return false;

    // The office editors fetch the file server-side, so they cannot open a
    // vault-protected one.
    if (isInsideVault(resource.path) && claim.app === 'office') return false;

    // A claim may exist purely for icon mapping or a + New entry (rclone-crypt's
    // `.vault` folder claim has no route, and Vue's router.hasRoute() rejects
    // it); without a route there is nothing to open.
    return !!claim.routeName;
}

/**
 * `getAllOpenWithActions`: every app that can open this resource, the
 * `hasPriority` ones first. Empty for folders and for anything unclaimed —
 * Vue then falls back to the download action.
 */
export function openWithClaims(resource: Resource) {
    return subject.value.fileExtensions
        .filter((claim) => (claim.type ?? 'file') === resource.type && claims(claim, resource))
        .sort((a, b) => Number(b.hasPriority) - Number(a.hasPriority));
}

/** `getDefaultAction`: the first of those, or undefined. */
export function defaultAppFor(resource: Resource) {
    return openWithClaims(resource)[0];
}

/** The label a claim shows in Open with, falling back to the app's name. */
export function claimLabel(claim: ApplicationFileExtension) {
    const label = typeof claim.label === 'function' ? claim.label() : claim.label;
    return label || subject.value.apps[claim.app ?? '']?.name || claim.app || '';
}

/** `useFileActionsCreateNewFile.ts:43` — the claims + New can create. */
export function creatableClaims(): ApplicationFileExtension[] {
    const byExtension = new Map<string, ApplicationFileExtension>();
    for (const claim of subject.value.fileExtensions) {
        if (!claim.newFileMenu || !claim.extension) continue;
        const existing = byExtension.get(claim.extension);
        if (!existing || claim.hasPriority) byExtension.set(claim.extension, claim);
    }
    return [...byExtension.values()];
}
