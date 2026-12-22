import {BehaviorSubject} from 'rxjs';

import {
    observeAbilitiesLoaded,
    observeHasPermission,
    observeMyAbilityRules,
    observeMyPermissions,
} from '@plaatfm/core/queries/servers/role';

import type {Database} from '@nozbe/watermelondb';

const mockCurrentUser = new BehaviorSubject<{roles?: string | null} | undefined>(undefined);

const mockRoles = new BehaviorSubject<{permissions: string[]}[]>([]);

const mockRolesQuery = {observeWithColumns: jest.fn(() => mockRoles.asObservable())};

jest.mock('@plaatfm/core/queries/servers/user', () => ({
    observeCurrentUser: jest.fn(() => mockCurrentUser.asObservable()),
}));

const database = {
    get: jest.fn(() => ({query: jest.fn(() => mockRolesQuery)})),
} as unknown as Database;

beforeEach(() => {
    mockCurrentUser.next(undefined);
    mockRoles.next([]);
});

describe('Role Queries', () => {
    describe('observeRoleDefinitions', () => {
        it.todo('add tests for observeRoleDefinitions');
    });

    describe('queryRoles', () => {
        it.todo('add tests for queryRoles');
    });

    describe('getRoleById', () => {
        it.todo('add tests for getRoleById');
    });

    describe('queryRolesByNames', () => {
        it.todo('add tests for queryRolesByNames');
    });

    describe('observeMyRoles', () => {
        it.todo('add tests for observeMyRoles');
    });

    describe('observeMyRoleModels', () => {
        it.todo('add tests for observeMyRoleModels');
    });

    describe('observeMyPermissions', () => {
        it('flattens the permissions of the user roles and narrows repeats', () => {
            const seen: string[][] = [];
            const sub = observeMyPermissions(database).subscribe((permissions) => seen.push(permissions));

            mockCurrentUser.next({roles: 'admin'});
            mockRoles.next([{permissions: ['read-all:Setting', 'update-all:Setting']}]);
            mockRoles.next([{permissions: ['read-all:Setting', 'update-all:Setting']}]);
            mockRoles.next([{permissions: ['read-all:Drive']}]);

            expect(seen).toEqual([[], ['read-all:Setting', 'update-all:Setting'], ['read-all:Drive']]);

            sub.unsubscribe();
        });
    });

    describe('observeHasPermission', () => {
        it('checks a permission across the role set', () => {
            const seen: boolean[] = [];
            const sub = observeHasPermission(database, 'read-all:Setting').subscribe((allowed) => seen.push(allowed));

            mockCurrentUser.next({roles: 'admin user'});
            mockRoles.next([{permissions: ['read:Favorite']}, {permissions: ['read-all:Setting']}]);

            expect(seen).toEqual([false, true]);

            sub.unsubscribe();
        });
    });

    describe('observeMyAbilityRules', () => {
        it('never emits loaded=true with rules still in flight', () => {
            const seen: {loaded: boolean; rules: string[]}[] = [];
            const sub = observeMyAbilityRules(database).subscribe((ability) => seen.push(ability));

            mockCurrentUser.next({roles: 'spaceadmin'});
            mockRoles.next([{permissions: ['read-all:Drive', 'update-all:Drive']}]);

            expect(seen).toEqual([
                {loaded: false, rules: []},
                {loaded: true, rules: ['read-all:Drive', 'update-all:Drive']},
            ]);

            sub.unsubscribe();
        });

        it('treats an unset (null) roles column as not loaded', () => {
            const seen: {loaded: boolean; rules: string[]}[] = [];
            const sub = observeMyAbilityRules(database).subscribe((ability) => seen.push(ability));

            // An unset @text column reads back as null live; the gate must not
            // read that as a settled, empty assignment.
            mockCurrentUser.next({roles: null});

            expect(seen).toEqual([{loaded: false, rules: []}]);

            sub.unsubscribe();
        });

        it('settles loaded with no rules for an empty assignment', () => {
            const seen: {loaded: boolean; rules: string[]}[] = [];
            const sub = observeMyAbilityRules(database).subscribe((ability) => seen.push(ability));

            mockCurrentUser.next({roles: ''});

            expect(seen).toEqual([
                {loaded: false, rules: []},
                {loaded: true, rules: []},
            ]);

            sub.unsubscribe();
        });
    });

    describe('observeAbilitiesLoaded', () => {
        it('is false until the entry action writes the user roles and their records are readable', () => {
            const seen: boolean[] = [];
            const sub = observeAbilitiesLoaded(database).subscribe((loaded) => seen.push(loaded));

            mockCurrentUser.next({roles: undefined});
            // The user write lands a tick before the role query emits: still not
            // loaded, or a gate renders loaded=true with rules=[] and bounces.
            mockCurrentUser.next({roles: 'admin'});
            mockRoles.next([{permissions: ['read-all:Setting']}]);

            expect(seen).toEqual([false, true]);

            sub.unsubscribe();
        });

        it('is settled-loaded for an explicitly empty assignment', () => {
            const seen: boolean[] = [];
            const sub = observeAbilitiesLoaded(database).subscribe((loaded) => seen.push(loaded));

            mockCurrentUser.next({roles: ''});

            expect(seen).toEqual([false, true]);

            sub.unsubscribe();
        });
    });
});
