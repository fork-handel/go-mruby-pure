import {Database, Q} from '@nozbe/watermelondb';
import {combineLatest, of as of$, type Observable} from 'rxjs';
import {distinctUntilChanged, map, switchMap} from 'rxjs/operators';

import {MM_TABLES, SYSTEM_IDENTIFIERS} from '@plaatfm/core/constants/database';
import {observeSystemValue} from '@plaatfm/core/queries/servers/system';
import {observeCurrentUser} from '@plaatfm/core/queries/servers/user';
import {hasPermission} from '@plaatfm/core/utils/role';

import type RoleModel from '@plaatfm/core/database/models/server/role';
import type {UnifiedRoleDefinition} from '@plaatfm/core/client/rest/types';

export type MyAbilityRules = {loaded: boolean; rules: string[]};

const {ROLE} = MM_TABLES.SERVER;

const sameStringArray = (a: string[], b: string[]) => a.length === b.length && a.every((v, i) => v === b[i]);

const sameRoleDefinitions = (a: UnifiedRoleDefinition[], b: UnifiedRoleDefinition[]) => {
    return (
        a.length === b.length &&
        a.every((role, index) => role.id === b[index]?.id && JSON.stringify(role) === JSON.stringify(b[index]))
    );
};

export const observeRoleDefinitions = (database: Database) => {
    return observeSystemValue<UnifiedRoleDefinition[]>(database, SYSTEM_IDENTIFIERS.ROLE_DEFINITIONS).pipe(
        switchMap((value) => of$(value || [])),
        distinctUntilChanged(sameRoleDefinitions),
    );
};

export const queryRoles = (database: Database) => {
    return database.collections.get<RoleModel>(ROLE).query();
};

export const getRoleById = async (database: Database, roleId: string): Promise<RoleModel | undefined> => {
    try {
        return await database.get<RoleModel>(ROLE).find(roleId);
    } catch {
        return undefined;
    }
};

export const queryRolesByNames = (database: Database, names: string[]) => {
    return database.get<RoleModel>(ROLE).query(Q.where('name', Q.oneOf(names)));
};

/** The role names on the current user record, as mattermost keeps them on `user.roles`. */
export const observeMyRoles = (database: Database) => {
    return observeCurrentUser(database).pipe(
        switchMap((u) => of$(u?.roles)),
        distinctUntilChanged(),
    );
};

/** The Role records the current user holds, kept current when their permissions change. */
export const observeMyRoleModels = (database: Database) => {
    return observeMyRoles(database).pipe(
        switchMap((roles) => {
            const names = (roles ?? '').split(' ').filter(Boolean);
            return names.length
                ? queryRolesByNames(database, names).observeWithColumns(['permissions'])
                : of$([] as RoleModel[]);
        }),
    );
};

/** The flattened permission set of the account's roles, what `hasPermission` reads. */
export const observeMyPermissions = (database: Database) => {
    return observeMyRoleModels(database).pipe(
        map((roles) => {
            const permissions = new Set<string>();
            for (const role of roles) {
                role.permissions.forEach(permissions.add, permissions);
            }
            return [...permissions];
        }),
        distinctUntilChanged(sameStringArray),
    );
};

export const observeHasPermission = (database: Database, permission: string, defaultValue = false) => {
    return observeMyRoleModels(database).pipe(
        map((roles) => (roles.length ? hasPermission(roles, permission) : defaultValue)),
        distinctUntilChanged(),
    );
};

/**
 * One snapshot of the account's role state: settled (`loaded`) only once the
 * entry action has written the account's roles as a string AND the role
 * records they name are readable. An unset roles column reads back as null
 * (not undefined), so the check is `typeof === 'string'` — the original
 * `!== undefined` gate passed the moment the user record existed, rendered
 * loaded=true with rules=[] and bounced entitled admins to home (observed
 * live, spec 15 e2e). An explicitly empty assignment (roles written, none
 * named) is settled: loaded with no rules.
 */
const toAbilityRules = (roles: string | undefined, models: RoleModel[]): MyAbilityRules => {
    const permissions = new Set<string>();
    for (const role of models) {
        role.permissions.forEach(permissions.add, permissions);
    }
    return {
        loaded: typeof roles === 'string' && (models.length > 0 || roles.trim() === ''),
        rules: [...permissions],
    };
};

/**
 * The gate's view of the account's permissions as one atomic snapshot:
 * `loaded` and `rules` from the same combineLatest emission, so a screen
 * can never render the loaded-but-empty frame the user-write-only gate +
 * observeMyPermissions produced as two independent streams.
 */
export const observeMyAbilityRules = (database: Database): Observable<MyAbilityRules> => {
    return combineLatest([observeMyRoles(database), observeMyRoleModels(database)]).pipe(
        map(([roles, models]) => toAbilityRules(roles, models)),
        distinctUntilChanged((a, b) => a.loaded === b.loaded && sameStringArray(a.rules, b.rules)),
    );
};

/** The loaded half of observeMyAbilityRules, for callers that only need the gate. */
export const observeAbilitiesLoaded = (database: Database) => {
    return observeMyAbilityRules(database).pipe(
        map((ability) => ability.loaded),
        distinctUntilChanged(),
    );
};
