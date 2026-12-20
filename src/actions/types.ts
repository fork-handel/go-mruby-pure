import type {Drive} from '@/api/rest/types';
import type {Resource} from '@/api/rest/webdav';
import type {IconName} from '@/components/adw/GtkImage';

/** Everything an action needs, passed in rather than pulled from hooks. */
export type ActionContext = {
    /** The server the action targets, so server-scoped stores are read by key. */
    serverUrl: string;
    driveId: string;
    /** The folder currently open. */
    path: string;
    /**
     * DAV permission letters of the folder currently open, when the view
     * resolved one. The create/upload menu gates on these: upstream's
     * `currentFolder.canCreate()` (`useFileActionsCreateNewFolder`).
     */
    folderPermissions?: string;
    resources: Resource[];
    /** Optional: the drive/space this action targets (used by space admin actions). */
    drive?: Drive;
    navigate: (href: string) => void;
    /** Supplied by the UI so actions stay free of components. Resolves null on cancel. */
    prompt: (title: string, initial?: string) => Promise<string | null>;
    confirm: (title: string) => Promise<boolean>;
};

/**
 * Vue's ActionCategory (web-pkg's composables/actions/types.ts). Only
 * 'primary' means anything here: ContextActionMenu.vue groups an action's
 * 'primary'-category siblings under one "Open with..." flyout
 * (ContextActions.vue's menuItemsPrimary/menuItemsPrimaryDrop) instead of
 * listing them inline — see ContextActions.tsx.
 */
export type ActionCategory = 'primary' | 'secondary' | 'tertiary' | 'quaternary';

export type FileAction = {
    id: string;
    label: string;
    icon?: IconName;
    /** Lower sorts first. */
    priority?: number;
    category?: ActionCategory;
    /** Renders in the destructive style wherever the action is shown. */
    destructive?: boolean;
    /** ActionMenuItem.vue's `action.shortcut`, shown at the row's end. */
    shortcut?: string;
    /** A URL rather than a named icon — ActionMenuItem.vue's `action.img`. */
    img?: string;
    /** Shown instead of the label's tooltip when the action is unavailable. */
    disabledTooltip?: (ctx: ActionContext) => string;
    isEnabled: (ctx: ActionContext) => boolean;
    run: (ctx: ActionContext) => Promise<void> | void;
};

/** OpenCloud permission letters, see DavPermission in web-client. */
export const Permission = {
    Deletable: 'D',
    Renameable: 'N',
    Moveable: 'V',
    Updateable: 'NV',
    FileUpdateable: 'W',
    FolderCreateable: 'CK',
} as const;

/** web-client's `canEditTags()` on a plain resource. */
export const canEditTags = (resource: Resource) =>
    [Permission.Updateable, Permission.FileUpdateable, Permission.FolderCreateable].some((letter) =>
        resource.permissions.includes(letter),
    );

export const can = (resource: Resource, permission: string) => resource.permissions.includes(permission);

/**
 * web-client's `canCreate()` on the open folder, read through the context:
 * the create-new entries are offered only where the folder is createable.
 * Absent letters (no folder resolved yet, or a view that publishes none) do
 * not hide creation — an unresolved folder must not blank the menu, and the
 * server still refuses a genuinely read-only one.
 */
export const canCreatePermissions = (permissions?: string) =>
    permissions === undefined || permissions.includes(Permission.FolderCreateable);

export const canCreateInFolder = (ctx: ActionContext) => canCreatePermissions(ctx.folderPermissions);

export const allCan = (resources: Resource[], permission: string) =>
    resources.length > 0 && resources.every((r) => can(r, permission));
