/* LibreGraph / OCIS DTOs used by schema-aligned REST modules. */

export type Identity = {
    id?: string;
    displayName?: string;
    '@libre.graph.userType'?: string;
};

export type IdentitySet = {
    application?: Identity;
    device?: Identity;
    user?: Identity;
    group?: Identity;
};

export type Quota = {
    deleted?: number;
    remaining?: number;
    state?: string;
    total?: number;
    used?: number;
};

export type ItemReference = {
    driveId?: string;
    driveType?: string;
    id?: string;
    name?: string;
    path?: string;
};

export type DriveItem = {
    id?: string;
    createdBy?: IdentitySet;
    createdDateTime?: string;
    description?: string;
    eTag?: string;
    lastModifiedBy?: IdentitySet;
    lastModifiedDateTime?: string;
    name?: string;
    /** Full item path, carried by WebDAV listings; the resource transformer derives parentPath from it. */
    path?: string;
    parentReference?: ItemReference;
    webUrl?: string;
    cTag?: string;
    deleted?: {state?: string};
    file?: {mimeType?: string};
    folder?: {childCount?: number};
    remoteItem?: Record<string, unknown>;
    size?: number;
    webDavUrl?: string;
    specialFolder?: {name: 'image' | 'readme'};
    permissions?: Permission[];
    '@UI.Hidden'?: boolean;
    '@libre.graph.me.following'?: boolean;
    '@libre.graph.tags'?: string[];
    '@microsoft.graph.downloadUrl'?: string;
};

export type Drive = {
    id?: string;
    createdBy?: IdentitySet;
    createdDateTime?: string;
    description?: string;
    eTag?: string;
    lastModifiedBy?: IdentitySet;
    lastModifiedDateTime?: string;
    name: string;
    parentReference?: ItemReference;
    webUrl?: string;
    driveType?: string;
    driveAlias?: string;
    owner?: IdentitySet;
    quota?: Quota;
    items?: DriveItem[];
    root?: DriveItem;
    special?: DriveItem[];
    '@libre.graph.hasTrashedItems'?: boolean;
    '@libre.graph.contentType'?: string;
};

export type User = {
    id?: string;
    accountEnabled?: boolean;
    appRoleAssignments?: Array<Record<string, unknown>>;
    displayName: string;
    drives?: Drive[];
    drive?: Drive;
    identities?: Array<Record<string, unknown>>;
    mail?: string;
    memberOf?: Array<Record<string, unknown>>;
    onPremisesSamAccountName: string;
    passwordProfile?: Record<string, unknown>;
    surname?: string;
    givenName?: string;
    userType?: string;
    preferredLanguage?: string;
    signInActivity?: Record<string, unknown>;
    /** Role names stored on the user record (`user.roles`); read by the role queries. */
    roles?: string;
};

export type Group = {
    id?: string;
    description?: string;
    displayName?: string;
    groupTypes?: string[];
    members?: User[];
    'members@odata.bind'?: string[];
};

export type AppRole = {
    allowedMemberTypes?: string[];
    description?: string;
    displayName?: string;
    id?: string;
    isEnabled?: boolean;
    origin?: string;
    resourceDisplayName?: string;
};

export type Application = {
    id: string;
    appRoles?: AppRole[];
    displayName?: string | null;
};

export type ActivityTimes = {
    recordedTime: string;
};

export type ActivityTemplate = {
    message: string;
    variables?: Record<string, unknown>;
};

export type Activity = {
    id: string;
    times: ActivityTimes;
    template: ActivityTemplate;
};

export type LinkType = 'view' | 'edit' | 'upload' | 'createOnly' | 'blocksDownload' | 'internal';

export type UnifiedRolePermission = {
    allowedResourceActions?: string[];
    condition?: string;
};

export type UnifiedRoleDefinition = {
    description?: string;
    displayName?: string;
    id?: string;
    rolePermissions?: UnifiedRolePermission[];
    '@libre.graph.weight'?: number;
};

/** @deprecated Use UnifiedRoleDefinition. Kept for compatibility during migration. */
export type ShareRole = UnifiedRoleDefinition;

export type SharePointIdentitySet = {
    user?: Identity;
    group?: Identity;
};

export type SharingInvitation = {
    invitedBy?: IdentitySet;
};

export type SharingLink = {
    type?: LinkType;
    preventsDownload?: boolean;
    webUrl?: string;
    '@libre.graph.displayName'?: string;
    '@libre.graph.quickLink'?: boolean;
};

export type Permission = {
    id?: string;
    hasPassword?: boolean;
    expirationDateTime?: string | null;
    createdDateTime?: string | null;
    grantedToV2?: SharePointIdentitySet;
    link?: SharingLink;
    roles?: string[];
    grantedToIdentities?: IdentitySet[];
    '@libre.graph.permissions.actions'?: string[];
    invitation?: SharingInvitation;
};
