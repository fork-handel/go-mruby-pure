import {BehaviorSubject} from 'rxjs';

export type AbilityAction =
    | 'create'
    | 'read'
    | 'update'
    | 'delete'
    | 'create-all'
    | 'read-all'
    | 'update-all'
    | 'delete-all'
    | 'set-quota-all';

export type AbilitySubject =
    | 'Account'
    | 'Drive'
    | 'Favorite'
    | 'Group'
    | 'Language'
    | 'Logo'
    | 'PublicLink'
    | 'ReadOnlyPublicLinkPassword'
    | 'Role'
    | 'Setting'
    | 'Share';

export type Rule = `${AbilityAction}:${AbilitySubject}`;

export type AbilitiesState = {
    /** The permission names the account's role carries. */
    permissions: string[];

    /** Those names resolved to `action:subject`, which `can()` reads. */
    rules: Rule[];

    /** The role itself, for the account screen to show. */
    roleId: string | null;
    roleName: string | null;
};

/**
 * Category B (process-local): the signed-in account's permissions/role.
 *
 * Server-scoped, so it is keyed by `serverUrl` like
 * refs/mattermost-mobile/app/store/team_load_store.ts: a switch can never show
 * one server's abilities for another, and no reset is needed. Read it in React
 * through `useAbilities(serverUrl)` (src/hooks/abilities.ts) and outside React
 * through the getters below.
 *
 * web-runtime/src/services/auth/abilities.ts, without CASL. The settings
 * service answers with permission names; each grants some (action, subject)
 * rules held as the string `action:subject`, so asking is a Set lookup.
 */
const DEFAULT_STATE: AbilitiesState = {
    permissions: [],
    rules: [],
    roleId: null,
    roleName: null,
};

const subjects: {[serverUrl: string]: BehaviorSubject<AbilitiesState>} = {};

export const getAbilitiesSubject = (serverUrl: string) => {
    if (!subjects[serverUrl]) {
        subjects[serverUrl] = new BehaviorSubject(DEFAULT_STATE);
    }
    return subjects[serverUrl];
};

/**
 * `serverUrl` is optional only for the non-React extension-evaluation path that
 * has no server context (vault_store's engine lookup); it gets the defaults.
 */
export const getAbilitiesState = (serverUrl?: string) =>
    serverUrl ? getAbilitiesSubject(serverUrl).value : DEFAULT_STATE;

/** Verbatim from abilities.ts's `abilities` map. */
const PERMISSIONS: Record<string, Rule[]> = {
    'Accounts.ReadWrite.all': ['create-all:Account', 'delete-all:Account', 'read-all:Account', 'update-all:Account'],
    'Favorites.List.own': ['read:Favorite'],
    'Favorites.Write.own': ['create:Favorite', 'update:Favorite'],
    'Groups.ReadWrite.all': ['create-all:Group', 'delete-all:Group', 'read-all:Group', 'update-all:Group'],
    'Language.ReadWrite.all': ['read-all:Language', 'update-all:Language'],
    'Logo.Write.all': ['update-all:Logo'],
    'PublicLink.Write.all': ['create-all:PublicLink'],
    'ReadOnlyPublicLinkPassword.Delete.all': ['delete-all:ReadOnlyPublicLinkPassword'],
    'Roles.ReadWrite.all': ['create-all:Role', 'delete-all:Role', 'read-all:Role', 'update-all:Role'],
    'Shares.Write.all': ['create-all:Share', 'update-all:Share'],
    'Settings.ReadWrite.all': ['read-all:Setting', 'update-all:Setting'],
    'Drives.Create.all': ['create-all:Drive'],
    'Drives.ReadWriteEnabled.all': ['delete-all:Drive', 'update-all:Drive'],
    'Drives.List.all': ['read-all:Drive'],
    'Drives.ReadWriteProjectQuota.all': ['set-quota-all:Drive'],
};

/** `getAbilities`: the rules a set of permission names grants. */
export function rulesFor(permissions: string[]): Rule[] {
    return [...new Set(permissions.flatMap((permission) => PERMISSIONS[permission] ?? []))];
}

export function setPermissions(serverUrl: string, permissions: string[]) {
    const subject = getAbilitiesSubject(serverUrl);
    const prev = subject.value;
    const rules = rulesFor(permissions);
    if (
        prev.permissions.join('\u0000') === permissions.join('\u0000') &&
        prev.rules.join('\u0000') === rules.join('\u0000')
    ) {
        return;
    }
    subject.next({...prev, permissions, rules});
}

export function setRole(serverUrl: string, role: {id: string; displayName?: string; name?: string} | null) {
    const subject = getAbilitiesSubject(serverUrl);
    const prev = subject.value;
    const roleId = role?.id ?? null;
    const roleName = role?.displayName ?? role?.name ?? null;
    if (prev.roleId === roleId && prev.roleName === roleName) {
        return;
    }
    subject.next({...prev, roleId, roleName});
}

/**
 * Drops a terminated session's state. Scoped to one server: another account's
 * abilities keep their state.
 */
export function removeAbilities(serverUrl: string) {
    const subject = subjects[serverUrl];
    delete subjects[serverUrl];
    subject?.next(DEFAULT_STATE);
}

/**
 * CASL's `ability.can(action, subject)`. Readable outside the render tree,
 * which is what an action's `isEnabled` needs.
 */
export const can = (serverUrl: string, action: AbilityAction, subjectName: AbilitySubject) =>
    getAbilitiesSubject(serverUrl).value.rules.includes(`${action}:${subjectName}` as Rule);

/** The space actions' admin override: `delete-all`/`update-all` on Drive. */
export const isDriveAdmin = (serverUrl: string) =>
    can(serverUrl, 'delete-all', 'Drive') || can(serverUrl, 'update-all', 'Drive');
