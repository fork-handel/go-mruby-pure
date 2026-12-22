import {Platform} from 'react-native';

export {default as Screens} from '@plaatfm/core/constants/screens';
export * from '@plaatfm/core/constants/screens';

/** Brand accent color used for spinners and primary actions. */
export const BRAND_RUST = '#c84117';
export const BRAND_GROUND = '#1e1e20';
export const BRAND_GROUND_LIGHT = '#fafafa';
export const BRAND_ON_GROUND = '#ecedee';

export const CLIENT_ID: string = Platform.select({
    ios: 'plaat-fm-ios',
    android: 'plaat-fm-android',
    default: 'plaat-fm-web',
});

export const DESKTOP_CLIENT_ID = 'plaat-fm-desktop';

export const APP_GROUP = 'group.fm.plaat.app';

/**
 * Shared keychain group for the session, the way OpenCloud's iOS SDK does it
 * (OCAppIdentity.m: `appIdentifierPrefix + keychainAccessGroupIdentifier`).
 * The App Group's UserDefaults is a plaintext plist, so it carries only the
 * non-secret settings; the tokens live here, reachable by the extensions.
 */
export const KEYCHAIN_ACCESS_GROUP = 'A79KWU5V46.fm.plaat.shared';

export const GROUPWARE_PATH = '/groupware';

export const GROUPWARE_URL: string = '';

export const OX_URL: string = '';

export const ADMIN_SETTINGS_LEFT_NAV_OFFICE = 'com.github.opencloud-eu.web.admin-settings.left-nav.office';

export const FILES_FLOATING_ACTION_BUTTON = 'com.github.opencloud-eu.web.files.floating-action-button';
export const FILES_CONTEXT_ACTION_DUPLICATE = 'com.github.opencloud-eu.web.files.context-action.duplicate';
export const FILES_CONTEXT_ACTION_COPY = 'com.github.opencloud-eu.web.files.context-action.copy';
export const FILES_CONTEXT_ACTION_CREATE_SPACE_FROM_RESOURCE =
    'com.github.opencloud-eu.web.files.context-action.create-space-from-resource';
export const FILES_CONTEXT_ACTION_DELETE_FILE = 'com.github.opencloud-eu.web.files.context-action.delete-file';
export const FILES_CONTEXT_ACTION_DELETE_FILE_PERMANENT =
    'com.github.opencloud-eu.web.files.context-action.delete-file-permanent';
export const FILES_CONTEXT_ACTION_DISABLE_SYNC = 'com.github.opencloud-eu.web.files.context-action.disable-sync';
export const FILES_CONTEXT_ACTION_DOWNLOAD_ARCHIVE =
    'com.github.opencloud-eu.web.files.context-action.download-archive';
export const FILES_CONTEXT_ACTION_DOWNLOAD_FILE = 'com.github.opencloud-eu.web.files.context-action.download-file';
export const FILES_CONTEXT_ACTION_DOWNLOAD_FILE_FALLBACK =
    'com.github.opencloud-eu.web.files.context-action.download-file-fallback';
export const FILES_CONTEXT_ACTION_ENABLE_SYNC = 'com.github.opencloud-eu.web.files.context-action.enable-sync';
export const FILES_CONTEXT_ACTION_FAVORITE = 'com.github.opencloud-eu.web.files.context-action.favorite';
export const FILES_CONTEXT_ACTION_LOCK_VAULT = 'com.github.opencloud-eu.web.files.context-action.lock-vault';
export const FILES_CONTEXT_ACTION_MOVE = 'com.github.opencloud-eu.web.files.context-action.move';
export const FILES_CONTEXT_ACTION_NAVIGATE = 'com.github.opencloud-eu.web.files.context-action.navigate';
export const FILES_CONTEXT_ACTION_OPEN_SHORTCUT = 'com.github.opencloud-eu.web.files.context-action.open-shortcut';
export const FILES_CONTEXT_ACTION_RENAME = 'com.github.opencloud-eu.web.files.context-action.rename';
export const FILES_CONTEXT_ACTION_RESTORE_FILE = 'com.github.opencloud-eu.web.files.context-action.restore-file';
export const FILES_CONTEXT_ACTION_TOGGLE_HIDE_SHARE =
    'com.github.opencloud-eu.web.files.context-action.toggle-hide-share';
export const FILES_CONTEXT_ACTION_UNLOCK_VAULT = 'com.github.opencloud-eu.web.files.context-action.unlock-vault';
export const FILES_FOLDER_VIEW_RESOURCE_TABLE = 'com.github.opencloud-eu.web.files.folder-view.resource-table';
export const FILES_FOLDER_VIEW_RESOURCE_TABLE_CONDENSED =
    'com.github.opencloud-eu.web.files.folder-view.resource-table-condensed';
export const FILES_FOLDER_VIEW_RESOURCE_TILES = 'com.github.opencloud-eu.web.files.folder-view.resource-tiles';
export const FILES_QUICK_ACTION_COLLABORATOR = 'com.github.opencloud-eu.web.files.quick-action.collaborator';
export const FILES_QUICK_ACTION_QUICKLINK = 'com.github.opencloud-eu.web.files.quick-action.quicklink';

export const FILES_SEARCH = 'com.github.opencloud-eu.web.files.search';
export const FILES_SIDEBAR_ACTION_DETAILS = 'com.github.opencloud-eu.web.files.sidebar-action.details';
export const FILES_SPACES_ACTION_CREATE = 'com.github.opencloud-eu.web.files.spaces.action.create';
export const FILES_SPACES_BATCH_ACTION_DELETE = 'com.github.opencloud-eu.web.files.spaces.batch-action.delete';
export const FILES_SPACES_BATCH_ACTION_DISABLE = 'com.github.opencloud-eu.web.files.spaces.batch-action.disable';
export const FILES_SPACES_BATCH_ACTION_DUPLICATE = 'com.github.opencloud-eu.web.files.spaces.batch-action.duplicate';
export const FILES_SPACES_BATCH_ACTION_EDIT_QUOTA = 'com.github.opencloud-eu.web.files.spaces.batch-action.edit-quota';
export const FILES_SPACES_BATCH_ACTION_RESTORE = 'com.github.opencloud-eu.web.files.spaces.batch-action.restore';
export const FILES_SPACES_CONTEXT_ACTION_DELETE_SPACE_IMAGE =
    'com.github.opencloud-eu.web.files.spaces.context-action.delete-space-image';
export const FILES_SPACES_CONTEXT_ACTION_EDIT_DESCRIPTION =
    'com.github.opencloud-eu.web.files.spaces.context-action.edit-description';
export const FILES_SPACES_CONTEXT_ACTION_EDIT_README_CONTENT =
    'com.github.opencloud-eu.web.files.spaces.context-action.edit-readme-content';
export const FILES_SPACES_CONTEXT_ACTION_LOCK_VAULT =
    'com.github.opencloud-eu.web.files.spaces.context-action.lock-vault';
export const FILES_SPACES_CONTEXT_ACTION_NAVIGATE_TO_TRASH =
    'com.github.opencloud-eu.web.files.spaces.context-action.navigate-to-trash';
export const FILES_SPACES_CONTEXT_ACTION_RENAME = 'com.github.opencloud-eu.web.files.spaces.context-action.rename';
export const FILES_SPACES_CONTEXT_ACTION_SET_SPACE_ICON =
    'com.github.opencloud-eu.web.files.spaces.context-action.set-space-icon';
export const FILES_SPACES_CONTEXT_ACTION_SET_SPACE_IMAGE =
    'com.github.opencloud-eu.web.files.context-action.set-space-image';
export const FILES_SPACES_CONTEXT_ACTION_SHOW_MEMBERS =
    'com.github.opencloud-eu.web.files.spaces.context-action.show-members';
export const FILES_SPACES_CONTEXT_ACTION_UNLOCK_VAULT =
    'com.github.opencloud-eu.web.files.spaces.context-action.unlock-vault';
export const FILES_SPACES_CONTEXT_ACTION_UPLOAD_SPACE_IMAGE =
    'com.github.opencloud-eu.web.files.spaces.context-action.upload-space-image';
export const FILES_VAULT_INDICATOR_LOCKED = 'com.github.opencloud-eu.web.files.vault-indicator.locked';
export const FILES_VAULT_INDICATOR_UNLOCKED = 'com.github.opencloud-eu.web.files.vault-indicator.unlocked';

export const RCLONE_CRYPT_VAULT = 'com.github.opencloud-eu.web.rclone-crypt.vault';

export const SEARCH_SEARCH_BAR = 'com.github.opencloud-eu.web.search.search-bar';

export const ACCOUNT_NAV_ITEMS = 'com.github.opencloud-eu.web.account.navItems';

export const RUNTIME_PREFERENCES_PANELS_APP_TOKENS =
    'com.github.opencloud-eu.web.runtime.preferences-panels.app-tokens';

export const FILES_SIDEBAR_PANEL_PREFIX = 'com.github.opencloud-eu.web.files.sidebar-panel.';
export const FILES_TRASH_ACTION_PREFIX = 'com.github.opencloud-eu.web.files.trash-action.';
export const FILES_UPLOAD_ACTION_PREFIX = 'com.github.opencloud-eu.web.files.upload-action.';
export const APP_MENU_ITEM_PREFIX = 'app.';

export const COPILOT_LAUNCHER = 'com.github.opencloud-eu.web.app.copilot.launcher';

// Mattermost-mobile compat exports (used by copied session/network/store code).
export {default as Database} from '@plaatfm/core/constants/database';
export {default as Events} from '@plaatfm/core/constants/events';
export {default as Launch, type LaunchType} from '@plaatfm/core/constants/launch';
export {default as License} from '@plaatfm/core/constants/license';
export {default as General} from '@plaatfm/core/constants/general';
export {default as Preferences} from '@plaatfm/core/constants/preferences';
export {default as Network} from '@plaatfm/core/constants/network';
