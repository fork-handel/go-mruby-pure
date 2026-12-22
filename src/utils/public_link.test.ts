import {resolvePublicLinkTarget} from '@/utils/public_link';

import type {Resource} from '@plaatfm/core/client/rest/public_link';

const resource = (overrides: Partial<Resource> = {}) =>
    ({
        id: 'root',
        name: 'Share',
        path: '/',
        type: 'folder',
        permissions: 'R',
        ...overrides,
    }) as Resource;

describe('resolvePublicLinkTarget', () => {
    it('redirects when the link asked for one', () => {
        expect(resolvePublicLinkTarget(resource(), '/folder', '/f/abc')).toEqual({
            type: 'redirect',
            path: '/f/abc',
        });
    });

    it('uploads when the link grants create permission', () => {
        expect(resolvePublicLinkTarget(resource({permissions: 'CK'}), '/')).toEqual({type: 'upload'});
        expect(resolvePublicLinkTarget(resource({permissions: 'RC'}), '/')).toEqual({type: 'upload'});
    });

    it('opens a single-file link', () => {
        expect(resolvePublicLinkTarget(resource({type: 'file', path: '/note.txt'}), '/')).toEqual({
            type: 'file',
            path: '/note.txt',
        });
    });

    it('browses a folder link at the requested path', () => {
        expect(resolvePublicLinkTarget(resource(), '/folder/sub')).toEqual({
            type: 'browse',
            path: '/folder/sub',
        });
    });
});
