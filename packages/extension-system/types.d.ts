import type * as Y from 'yjs';

/**
 * The extension system's own definitions of the shapes the app hands to
 * extensions. They mirror the app's types structurally; the app keeps its own.
 */

/** A file or folder as the app and its extensions see it (a parsed WebDAV entry). */

export type Resource = {
    id: string;
    fileId?: string;
    isInVault?: boolean;
    name: string;
    path: string;
    type: 'file' | 'folder';
    size: number;
    mtime: string;
    mime?: string;
    etag?: string;
    permissions: string;
    favorite: boolean;
    parentId?: string;
    owner?: {id?: string; displayName?: string};
    shareTypes?: number[];
    shareRoot?: string;
    locked?: boolean;
    lockOwner?: string;
    lockTime?: string;
    processing?: boolean;
    privateLink?: string;
    tags?: string[];
    hasPreview?: boolean;
    extraProps?: Record<string, unknown>;
    downloadURL?: string;
    audio?: Record<string, unknown>;
    image?: Record<string, unknown>;
    photo?: Record<string, unknown>;
    location?: Record<string, unknown>;
    motionPhoto?: Record<string, unknown>;
    livePhoto?: Record<string, unknown>;
    driveId?: string;
    hidden?: boolean;
    syncEnabled?: boolean;
    sharedWith?: {id?: string; displayName?: string; shareType: number}[];
    sharedBy?: {id?: string; displayName?: string}[];
    deletedAt?: string;
};

/** LibreGraph / oCIS DTOs: the server's vocabulary, shared by the app, its commands and the extensions. */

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

export type ItemReference = {
    driveId?: string;
    driveType?: string;
    id?: string;
    name?: string;
    path?: string;
};

export type Quota = {
    deleted?: number;
    remaining?: number;
    state?: string;
    total?: number;
    used?: number;
};

export type SharePointIdentitySet = {
    user?: Identity;
    group?: Identity;
};

export type LinkType = 'view' | 'edit' | 'upload' | 'createOnly' | 'blocksDownload' | 'internal';

export type SharingLink = {
    type?: LinkType;
    preventsDownload?: boolean;
    webUrl?: string;
    '@libre.graph.displayName'?: string;
    '@libre.graph.quickLink'?: boolean;
};

export type SharingInvitation = {
    invitedBy?: IdentitySet;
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

/** A Drive once `buildSpace` has given it the fields a Resource has. */
export type Space = Drive & {
    type: 'space';
    /** `personal`, `project`, `share`, `mountpoint` or `public`. */
    driveType?: string;
    /** What the caller may do with the space itself. */
    graphPermissions?: string[];
};

export interface YjsAdapter {
    /**
     * Populate an empty Y.Doc from the native file content. Called once per
     * document by the elected hydrating client, unless stale recovery re-runs
     * it. Other clients receive the resulting Y.Doc state through the Yjs
     * sync.
     *
     * Must be a no-op if the Y.Doc already has app data.
     *
     * **Must be synchronous.** Stale recovery wipes the shared document and
     * re-seeds it, and it relies on that running in one go: yielding partway
     * through lets a remote update move the recovery claim.
     */
    hydrate(ydoc: Y.Doc, content: string): void;

    /**
     * Render the current Y.Doc state to the native file format for WebDAV PUT
     * and the local `isDirty` check in the app wrapper. Runs continuously and
     * on every peer, triggered by Y.Doc/meta changes.
     */
    serialize(ydoc: Y.Doc): string | Promise<string>;

    /**
     * Returns true if the adapter has populated the Y.Doc with app data.
     * Used to detect "doc is empty, needs hydration" without the caller
     * knowing the adapter's shared-type layout.
     */
    hasContent(ydoc: Y.Doc): boolean;

    /**
     * Wipe the adapter's shared content so `hasContent` returns false again.
     * Called when the persisted Y.Doc turns out to be stale (e.g. an external
     * file write happened between sessions); the elected client then
     * re-hydrates from the fresh native content.
     *
     * Optional; adapters that omit this won't recover from a stale-state
     * signal in-place; the session falls back to forcing a full reload.
     */
    reset?(ydoc: Y.Doc): void;
}

export type ActionDescriptor = {
    id: string;
    title: string;
    description?: string;
    icon?: string;
    /** The action opens a panel the editor owns (search, emoji, table size). */
    opensPanel: boolean;
    children?: ActionDescriptor[];
};

export type ActionGroupDescriptor = {
    id: string;
    title: string;
    actions: ActionDescriptor[];
};

export type ContentType = 'plain-text' | 'markdown' | 'html' | 'tiptap-json';

export type BridgeStateValues = Record<string, unknown>;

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
    /**
     * Narrows a type claim per file, after the extension/mime match (web's `canOpen`): the claim is
     * ignored for a file it returns false for, so "Open with", the default action and the preview's
     * filmstrip all skip it.
     */
    canOpen?: (resource: Resource) => boolean;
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

export type AppConfig = Record<string, unknown>;

export type Handler = string | { action: string; target?: unknown } | { write: string };

export type Dispatch = (action: string, target?: unknown) => void;

export type Node = {
  /** A key of ALLOWED. Anything else renders nothing. */
  component: string;
  /**
   * JSON only. A prop named `on*` is an action rather than a function -- either
   * a bare name, or a name with the argument to send:
   *
   *   onPress: "tasks.new"
   *   onPress: { action: "contacts.open", target: "ada" }
   *
   * With no explicit target the handler's own first argument is sent, which is
   * what carries the text out of `GtkSearchBar.onChangeText`.
   */
  props?: Record<string, unknown>;
  /** Nodes for the props that take elements -- prefix, suffix, filter, children. */
  children?: Record<string, Node[]>;
  /**
   * One row's layout, Blueprint's `template ListItem`. Declared once and never
   * re-sent: what changes is the model it is rendered against, so a filter
   * result rebinds rows instead of rebuilding the pane.
   */
  template?: Node;
};
