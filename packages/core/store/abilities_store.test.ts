import {
    can,
    getAbilitiesState,
    getAbilitiesSubject,
    isDriveAdmin,
    removeAbilities,
    rulesFor,
    setPermissions,
    setRole,
} from '@plaatfm/core/store/abilities_store';

let counter = 0;
const newServer = () => `https://server-${++counter}.example`;

describe('abilities_store', () => {
    it('resolves permission names to rules', () => {
        expect(rulesFor(['Favorites.List.own', 'Favorites.Write.own'])).toEqual([
            'read:Favorite',
            'create:Favorite',
            'update:Favorite',
        ]);
    });

    it('dedupes rules across permissions', () => {
        expect(rulesFor(['Drives.Create.all', 'Drives.Create.all'])).toEqual(['create-all:Drive']);
    });

    it('sets permissions per server and exposes can()', () => {
        const serverUrl = newServer();
        const other = newServer();

        setPermissions(serverUrl, ['Drives.ReadWriteEnabled.all']);

        expect(can(serverUrl, 'delete-all', 'Drive')).toBe(true);
        expect(can(serverUrl, 'update-all', 'Drive')).toBe(true);
        expect(can(serverUrl, 'create-all', 'Drive')).toBe(false);
        expect(isDriveAdmin(serverUrl)).toBe(true);

        // Another server keeps its own (default) abilities.
        expect(getAbilitiesState(other)).toEqual({permissions: [], rules: [], roleId: null, roleName: null});
        expect(can(other, 'delete-all', 'Drive')).toBe(false);
        expect(isDriveAdmin(other)).toBe(false);
    });

    it('sets role', () => {
        const serverUrl = newServer();
        setRole(serverUrl, {id: 'r1', displayName: 'Admin'});
        expect(getAbilitiesState(serverUrl)).toMatchObject({roleId: 'r1', roleName: 'Admin'});
    });

    it('clears role', () => {
        const serverUrl = newServer();
        setRole(serverUrl, {id: 'r1', displayName: 'Admin'});
        setRole(serverUrl, null);
        expect(getAbilitiesState(serverUrl)).toMatchObject({roleId: null, roleName: null});
    });

    it('does not mutate the previous state in place', () => {
        const serverUrl = newServer();
        const before = getAbilitiesState(serverUrl);
        setPermissions(serverUrl, ['Drives.ReadWriteEnabled.all']);
        expect(getAbilitiesState(serverUrl)).not.toBe(before);
        expect(before.permissions).toEqual([]);
    });

    it('does not emit a no-op write', () => {
        const serverUrl = newServer();
        setPermissions(serverUrl, ['Drives.ReadWriteEnabled.all']);
        setRole(serverUrl, {id: 'r1', displayName: 'Admin'});
        const seen: unknown[] = [];
        const sub = getAbilitiesSubject(serverUrl).subscribe((s) => seen.push(s));

        setPermissions(serverUrl, ['Drives.ReadWriteEnabled.all']);
        setRole(serverUrl, {id: 'r1', displayName: 'Admin'});

        sub.unsubscribe();
        expect(seen).toHaveLength(1);
    });

    it('removes one server without touching the others', () => {
        const serverUrl = newServer();
        const other = newServer();
        setPermissions(serverUrl, ['Drives.ReadWriteEnabled.all']);
        setPermissions(other, ['Favorites.List.own']);

        removeAbilities(serverUrl);

        expect(getAbilitiesState(serverUrl)).toEqual({permissions: [], rules: [], roleId: null, roleName: null});
        expect(can(serverUrl, 'delete-all', 'Drive')).toBe(false);
        expect(can(other, 'read', 'Favorite')).toBe(true);
    });
});
