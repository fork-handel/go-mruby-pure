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
export const EDIT_GROUP = 'edit-group';
export const CREATE_GROUP = 'create-group';
export const CREATE_USER = 'create-user';
export const ADD_TO_GROUPS = 'add-to-groups';
export const REMOVE_FROM_GROUPS = 'remove-from-groups';
export const LOGIN_USERS = 'login-users';
export const EDIT_PASSWORD = 'edit-password';
export const SIGN_OUT = 'sign-out';
export const SERVER_SWITCHER = 'server-switcher';
export const CREATE_APP_TOKEN = 'create-app-token';
export const AVATAR_DIALOG = 'avatar-dialog';
export const CREATE_SHORTCUT = 'create-shortcut';
export const CREATE_LINK = 'create-link';
export const EXPIRATION_DATE = 'expiration-date';
export const LINK_RENAME = 'link-rename';
export const LINK_PASSWORD = 'link-password';
export const PICKER = 'picker';
export const UPLOAD_CONFLICT = 'upload-conflict';
export const UNSAVED_CHANGES = 'unsaved-changes';
export const EDITOR_EMOJI = 'editor-emoji';
export const CREATE_SPACE = 'create-space';
export const SPACE_IMAGE = 'space-image';
export const SPACE_EMOJI = 'space-emoji';
export const SPACE_QUOTA = 'space-quota';
export const SPACE_MOVE_INFO = 'space-move-info';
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

// Dialog routes: dedicated route files under `app/(logged_in)/(dialog)/`,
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
