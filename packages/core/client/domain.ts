/**
 * web-client/src/helpers' type system: what a resource *is*, as narrowing
 * predicates, plus the two constant sets the server's vocabulary is spelled
 * in. Every one of these is a pure function of its argument -- nothing here
 * fetches, so nothing here is a query. The query layer calls them; see
 * `queries/useDrives.ts` for where a Drive becomes a Space.
 */

import type {Drive, Permission} from '@plaatfm/core/client/rest/types';
import type {Resource} from '@plaatfm/core/client/rest/webdav';

/** A Drive once `buildSpace` has given it the fields a Resource has. */
export type Space = Drive & {
    type: 'space';
    /** `personal`, `project`, `share`, `mountpoint` or `public`. */
    driveType?: string;
    /** What the caller may do with the space itself. */
    graphPermissions?: string[];
};

export type GraphSharePermissionValue = (typeof GraphSharePermission)[keyof typeof GraphSharePermission];

export type ShareType = (typeof ShareTypes)[keyof typeof ShareTypes];

/** `oc:share-types`, from web-client/src/helpers/share/type.ts. */
export const ShareTypes = {
    user: 0,
    group: 1,
    link: 3,
    guest: 4,
    /** A federated share from another server. */
    remote: 6,
    /** Frontend-only: an address-book contact, which becomes an emailed link. */
    contact: 100,
} as const;

/** Share types that name one person, as opposed to a group or the public. */
export const INDIVIDUAL_SHARE_TYPES: ShareType[] = [ShareTypes.user, ShareTypes.guest, ShareTypes.remote];

/** `@libre.graph.permissions.actions` values, from share/types.ts. */
export const GraphSharePermission = {
    createUpload: 'libre.graph/driveItem/upload/create',
    createPermissions: 'libre.graph/driveItem/permissions/create',
    createChildren: 'libre.graph/driveItem/children/create',
    readBasic: 'libre.graph/driveItem/basic/read',
    readPath: 'libre.graph/driveItem/path/read',
    readQuota: 'libre.graph/driveItem/quota/read',
    readContent: 'libre.graph/driveItem/content/read',
    readChildren: 'libre.graph/driveItem/children/read',
    readDeleted: 'libre.graph/driveItem/deleted/read',
    readPermissions: 'libre.graph/driveItem/permissions/read',
    readVersions: 'libre.graph/driveItem/versions/read',
    updatePath: 'libre.graph/driveItem/path/update',
    updateDeleted: 'libre.graph/driveItem/deleted/update',
    updatePermissions: 'libre.graph/driveItem/permissions/update',
    updateVersions: 'libre.graph/driveItem/versions/update',
    deleteStandard: 'libre.graph/driveItem/standard/delete',
    deleteDeleted: 'libre.graph/driveItem/deleted/delete',
    deletePermissions: 'libre.graph/driveItem/permissions/delete',
} as const;

/* ------------------------------- spaces -------------------------------- */

export const isSpaceResource = (resource: unknown): resource is Space =>
    (resource as Space | undefined)?.type === 'space';

const driveTypeIs = (resource: unknown, driveType: string) => (resource as Space | undefined)?.driveType === driveType;

export const isPersonalSpaceResource = (resource: unknown): resource is Space => driveTypeIs(resource, 'personal');

export const isProjectSpaceResource = (resource: unknown): resource is Space => driveTypeIs(resource, 'project');

export const isShareSpaceResource = (resource: unknown): resource is Space => driveTypeIs(resource, 'share');

export const isMountPointSpaceResource = (resource: unknown): resource is Space => driveTypeIs(resource, 'mountpoint');

export const isPublicSpaceResource = (resource: unknown): resource is Space => driveTypeIs(resource, 'public');

/** A space root is the drive itself: the path above it is the drive. */
export const isSpaceRoot = (resource: Pick<Resource, 'path'>) => resource.path === '/' || resource.path === '';

export const isPersonalSpaceRoot = (space: unknown, resource: Pick<Resource, 'path'>) =>
    isPersonalSpaceResource(space) && isSpaceRoot(resource);

/** space/functions.ts's `isManager`: holds every permission over the space. */
export const isManager = (space: Space | undefined) =>
    !!space?.graphPermissions?.includes(GraphSharePermission.updatePermissions);

/** `root.deleted.state`: a disabled space is in the spaces trash. */
export const isDisabled = (space: Space | undefined) =>
    (space as {root?: {deleted?: {state?: string}}} | undefined)?.root?.deleted?.state === 'trashed';

export const isOwner = (space: Space | undefined, userId: string | undefined) =>
    !!userId && (space as {owner?: {user?: {id?: string}}} | undefined)?.owner?.user?.id === userId;

const holds = (space: Space | undefined, permission: GraphSharePermissionValue) =>
    !!space?.graphPermissions?.includes(permission);

/**
 * No space, no space action -- the admin override answers "may you do this
 * to a space", never "is this a space". Upstream asks
 * `isProjectSpaceResource` first and only then the capability.
 */
const forSpace = (space: Space | undefined, allowed: () => boolean) => !!space && allowed();

const DELETE = GraphSharePermission.deletePermissions;
const UPLOAD = GraphSharePermission.createUpload;

/**
 * What may be done to a space, from space/functions.ts.
 *
 * These are NOT the DAV permission letters a file carries -- a Drive has
 * none. They are `@libre.graph.permissions.actions` on the space root, which
 * is why gating a space action on "is it a project space" is not the same
 * check and lets a viewer see Rename, Disable and Delete.
 *
 * `admin` stands in for upstream's CASL ability (`delete-all`/`update-all` on
 * Drive), which short-circuits each of these for an administrator.
 */
export const spaceCan = {
    /** Only a disabled space can be deleted for good. */
    beDeleted: (space: Space | undefined, admin = false) =>
        forSpace(space, () => isDisabled(space) && (admin || holds(space, DELETE))),

    rename: (space: Space | undefined, admin = false) => forSpace(space, () => admin || holds(space, DELETE)),

    editDescription: (space: Space | undefined, admin = false) => forSpace(space, () => admin || holds(space, DELETE)),

    /** Only a disabled space can be restored. */
    restore: (space: Space | undefined, admin = false) =>
        forSpace(space, () => isDisabled(space) && (admin || holds(space, DELETE))),

    /** Only an enabled space can be disabled. */
    disable: (space: Space | undefined, admin = false) =>
        forSpace(space, () => !isDisabled(space) && (admin || holds(space, DELETE))),

    share: (space: Space | undefined) => forSpace(space, () => holds(space, GraphSharePermission.createPermissions)),

    editImage: (space: Space | undefined, admin = false) =>
        forSpace(space, () => !isDisabled(space) && (admin || holds(space, UPLOAD))),

    editReadme: (space: Space | undefined, admin = false) =>
        forSpace(space, () => !isDisabled(space) && (admin || holds(space, UPLOAD))),

    editQuota: (space: Space | undefined, admin = false) => forSpace(space, () => admin || isManager(space)),

    upload: (space: Space | undefined) => forSpace(space, () => holds(space, UPLOAD)),

    create: (space: Space | undefined) => forSpace(space, () => holds(space, GraphSharePermission.createChildren)),

    listVersions: (space: Space | undefined) => forSpace(space, () => holds(space, GraphSharePermission.readVersions)),

    listShares: (space: Space | undefined) => forSpace(space, () => holds(space, GraphSharePermission.readPermissions)),
};

/**
 * `buildSpace`: a graph Drive carries no `type` or `path`, so on its own it
 * cannot answer the predicates above or be handed to anything that takes a
 * Resource. This is the normalising step, and per TanStack's guidance it
 * belongs in the `queryFn` rather than in `select` -- `select` is for
 * narrowing what a component subscribes to, and is not where data is made
 * correct.
 */
export function buildSpace(drive: Drive): Space {
    const space = drive as Space & {root?: {permissions?: {'@libre.graph.permissions.actions'?: string[]}[]}};

    return {
        ...drive,
        type: 'space',
        driveType: space.driveType,
        graphPermissions: (space.root?.permissions ?? []).flatMap(
            (permission) => permission['@libre.graph.permissions.actions'] ?? [],
        ),
    };
}

/* ------------------------------ resources ------------------------------- */

const has = (value: unknown, key: string) => !!value && typeof value === 'object' && Object.hasOwn(value, key);

export const isShareResource = (resource: Resource) => has(resource, 'sharedWith');

export const isOutgoingShareResource = (resource: Resource) =>
    isShareResource(resource) && !!(resource as Resource & {outgoing?: boolean}).outgoing;

export const isIncomingShareResource = (resource: Resource) =>
    isShareResource(resource) && !(resource as Resource & {outgoing?: boolean}).outgoing;

/** resource/functions.ts keys this off the deletion date. */
export const isTrashResource = (resource: Resource) => has(resource, 'deletedAt') || has(resource, 'ddate');

export const isSearchResource = (resource: Resource) => has(resource, 'highlights');

/** The item a received share is mounted at, rather than something inside it. */
export const isShareRoot = (resource: Resource) => !!resource.shareRoot && resource.shareRoot === resource.path;

/* -------------------------------- shares -------------------------------- */

export const isLinkShare = (permission: Permission) => !!permission.link;

export const isCollaboratorShare = (permission: Permission) => !!permission.grantedToV2;

/** Whether `@libre.graph.permissions.actions` allows an action on one share. */
export const allows = (permission: Permission, action: GraphSharePermissionValue) => {
    const actions = permission['@libre.graph.permissions.actions'];
    // A server that does not report them grants whatever the caller can reach.
    return !actions || actions.includes(action);
};
