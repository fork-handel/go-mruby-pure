/**
 * Screen ids for the app-owned routes, in mattermost-mobile's
 * `app/constants/screens.ts` shape: plain constants, one `Screens` object for
 * call sites, and sets that group routes by presentation for the adapter
 * (`src/utils/navigation.ts`). `AvailableScreens`
 * (`src/types/screens/navigation.ts`) is derived from the object, so an id that
 * is not registered here is a type error, not a runtime surprise.
 *
 * Extension routes are product-owned: `packages/extension-system/routerContext.js`
 * mounts each extension's `routes/**` under `(logged_in)/(home)`, and the
 * extension that owns a route builds its own links (mattermost's product
 * navigation helpers, specs/11 §12). Dynamic routes (`f/[fileId]`, the drive
 * alias routes, ...) stay with the feature that knows how to fill their path
 * segments, for the same reason.
 */

// Logged-out group: src/app/(logged_out)
export const ACCESS_DENIED = 'access-denied';
export const CHOOSER = 'chooser';
export const LOGIN = 'login';
export const SERVER = 'server';
export const SSO = 'sso';
export const SUCCESS = 'success';
export const WEB_OIDC_CALLBACK = 'web-oidc-callback';

// Logged-in group root: src/app/(logged_in). `dialog` and `actions` are
// presented by the authenticated stack itself today, so they have no group of
// their own yet (specs/11 P5 tracks moving them into a `(modals)` group).
export const HOME = '(home)';
export const DIALOG = 'dialog';
export const EDIT_GROUP = 'admin-settings/groups-edit';
export const CREATE_GROUP = 'admin-settings/groups-new';
export const CREATE_USER = 'admin-settings/users-new';
export const ADD_TO_GROUPS = 'admin-settings/users-add-to-groups';
export const REMOVE_FROM_GROUPS = 'admin-settings/users-remove-from-groups';
export const LOGIN_USERS = 'account/login-users';
export const EDIT_PASSWORD = 'account/edit-password';
export const SIGN_OUT = 'account/sign-out';
export const SERVER_SWITCHER = 'account/server-switcher';
export const CREATE_APP_TOKEN = 'account/app-tokens-new';
export const AVATAR_DIALOG = 'account/avatar';
export const CREATE_SHORTCUT = 'files/new-shortcut';
export const CREATE_LINK = 'files/links-new';
export const EXPIRATION_DATE = 'files/links-expiration-date';
export const LINK_RENAME = 'files/links-rename';
export const LINK_PASSWORD = 'files/links-password';
export const PICKER = 'files/picker';
export const UPLOAD_CONFLICT = 'files/upload-conflict';
export const UNSAVED_CHANGES = 'files/unsaved-changes';
export const EDITOR_EMOJI = 'files/editor-emoji';
export const CREATE_SPACE = 'files/spaces-new';
export const SPACE_IMAGE = 'files/spaces-image';
export const SPACE_EMOJI = 'files/spaces-emoji';
export const SPACE_QUOTA = 'files/spaces-quota';
export const SPACE_MOVE_INFO = 'files/spaces-move-info';
export const ACTIONS = 'actions';

// Home group: src/app/(logged_in)/(home)
export const APP_STORE = 'app-store';
export const LOGOUT = 'logout';
export const OPEN_CLOUD_MESH = 'open-cloud-mesh';
export const SEARCH = 'search/list';
// `/webfinger` is anonymous and `/webfinger/resolve` is gated, so it has no
// single screen id; nothing navigates to it by id.

export default {
    ACCESS_DENIED,
    ACTIONS,
    APP_STORE,
    CHOOSER,
    DIALOG,
    EDIT_GROUP,
    CREATE_GROUP,
    CREATE_USER,
    ADD_TO_GROUPS,
    REMOVE_FROM_GROUPS,
    LOGIN_USERS,
    EDIT_PASSWORD,
    SIGN_OUT,
    SERVER_SWITCHER,
    CREATE_APP_TOKEN,
    AVATAR_DIALOG,
    CREATE_SHORTCUT,
    CREATE_LINK,
    EXPIRATION_DATE,
    LINK_RENAME,
    LINK_PASSWORD,
    PICKER,
    UPLOAD_CONFLICT,
    UNSAVED_CHANGES,
    EDITOR_EMOJI,
    CREATE_SPACE,
    SPACE_IMAGE,
    SPACE_EMOJI,
    SPACE_QUOTA,
    SPACE_MOVE_INFO,
    HOME,
    LOGIN,
    LOGOUT,
    OPEN_CLOUD_MESH,
    SEARCH,
    SERVER,
    SSO,
    SUCCESS,
    WEB_OIDC_CALLBACK,
} as const;

// Screens that live in the logged-out stack.
export const UNAUTHENTICATED_SCREENS = new Set<string>([
    ACCESS_DENIED,
    CHOOSER,
    LOGIN,
    SERVER,
    SSO,
    SUCCESS,
    WEB_OIDC_CALLBACK,
]);

// Screens that live under the home group. Named after mattermost's set, which
// is its tab navigator: this app's home group is not a tab navigator, but it is
// the same presentation boundary (the group the adapter resolves ids into).
export const HOME_TAB_SCREENS = new Set<string>([APP_STORE, LOGOUT, OPEN_CLOUD_MESH, SEARCH]);

// No route is presented as a bottom sheet yet.
export const SCREENS_AS_BOTTOM_SHEET = new Set<string>();

// Dialog routes: dedicated route files under `app/(logged_in)/(dialog)/`, each nested at the
// URL it belongs to (admin-settings/users/new, files/spaces/quota, ...),
// presented transparentModal by that group's stack. Only ids and other
// serialisable values travel in their params.
export const DIALOG_ROUTES = new Set<string>([
    EDIT_GROUP,
    CREATE_GROUP,
    CREATE_USER,
    ADD_TO_GROUPS,
    REMOVE_FROM_GROUPS,
    LOGIN_USERS,
    EDIT_PASSWORD,
    SIGN_OUT,
    SERVER_SWITCHER,
    CREATE_APP_TOKEN,
    AVATAR_DIALOG,
    CREATE_SHORTCUT,
    CREATE_LINK,
    EXPIRATION_DATE,
    LINK_RENAME,
    LINK_PASSWORD,
    PICKER,
    UPLOAD_CONFLICT,
    UNSAVED_CHANGES,
    EDITOR_EMOJI,
    CREATE_SPACE,
    SPACE_IMAGE,
    SPACE_EMOJI,
    SPACE_QUOTA,
    SPACE_MOVE_INFO,
]);
