import type {Space} from '@plaatfm/core/client/domain';
import {resolveDriveAlias, toUrlDriveAlias} from '@plaatfm/core/utils/drive_alias';

const space = (overrides: Partial<Space> & {id: string}): Space => ({...overrides}) as Space;

// The server's personal drive alias is `personal/<user>` (live: `personal/admin`);
// this app's canonical URL form is bare `personal/...`. Both must resolve.
const personal = space({id: 'personal-1', driveType: 'personal', driveAlias: 'personal/admin'});
const project = space({id: 'project-1', driveType: 'project', driveAlias: 'project/test'});
const drives = [personal, project];

describe('resolveDriveAlias', () => {
    it('resolves a real-alias personal deep link', () => {
        const {drive, path} = resolveDriveAlias(drives, ['personal', 'admin', 'folder', 'file.txt']);

        expect(drive?.id).toBe('personal-1');
        expect(path).toBe('/folder/file.txt');
    });

    it('resolves a bare personal deep link to the same path (regression: cold-load Not found)', () => {
        const {drive, path} = resolveDriveAlias(drives, ['personal', 'folder', 'file.txt']);

        expect(drive?.id).toBe('personal-1');
        expect(path).toBe('/folder/file.txt');
    });

    it('resolves the bare personal root', () => {
        const {drive, path} = resolveDriveAlias(drives, ['personal']);

        expect(drive?.id).toBe('personal-1');
        expect(path).toBe('/');
    });

    it('resolves the real-alias personal root', () => {
        const {drive, path} = resolveDriveAlias(drives, ['personal', 'admin']);

        expect(drive?.id).toBe('personal-1');
        expect(path).toBe('/');
    });

    it('resolves upstream fake personal alias personal/home/...', () => {
        const {drive, path} = resolveDriveAlias(drives, ['personal', 'home', 'folder']);

        expect(drive?.id).toBe('personal-1');
        expect(path).toBe('/folder');
    });

    it('resolves a project space deep link', () => {
        const {drive, path} = resolveDriveAlias(drives, ['project', 'test', 'folder']);

        expect(drive?.id).toBe('project-1');
        expect(path).toBe('/folder');
    });

    it('does not match an alias prefix inside a segment', () => {
        expect(resolveDriveAlias(drives, ['project', 'testing', 'folder']).drive).toBeUndefined();
        expect(resolveDriveAlias(drives, ['personalXYZ', 'folder']).drive).toBeUndefined();
    });

    it('resolves nothing for an unknown space', () => {
        const {drive, path} = resolveDriveAlias(drives, ['nope', 'folder']);

        expect(drive).toBeUndefined();
        expect(path).toBe('/');
    });

    it('prefers the longest matching alias', () => {
        const nested = space({id: 'project-2', driveType: 'project', driveAlias: 'project/test/sub'});
        const {drive, path} = resolveDriveAlias([...drives, nested], ['project', 'test', 'sub', 'folder']);

        expect(drive?.id).toBe('project-2');
        expect(path).toBe('/folder');
    });

    it('resolves bare personal when the drive carries no alias', () => {
        const unaliased = space({id: 'personal-2', driveType: 'personal'});
        const {drive, path} = resolveDriveAlias([unaliased], ['personal', 'folder']);

        expect(drive?.id).toBe('personal-2');
        expect(path).toBe('/folder');
    });
});

describe('toUrlDriveAlias', () => {
    it('collapses the real personal alias to the canonical bare form', () => {
        expect(toUrlDriveAlias('personal/admin')).toBe('personal');
        expect(toUrlDriveAlias('personal')).toBe('personal');
    });

    it('leaves other aliases unchanged', () => {
        expect(toUrlDriveAlias('project/test')).toBe('project/test');
        expect(toUrlDriveAlias('share/someone')).toBe('share/someone');
    });
});
