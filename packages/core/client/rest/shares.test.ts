import {isLinkPermission, toCollaboratorShare, toLinkShare} from '@plaatfm/core/client/rest/shares';
import type {Permission} from '@plaatfm/core/client/rest/types';

describe('share mapping', () => {
    test('a link permission maps to a link share', () => {
        const permission = {
            id: 'p1',
            link: {type: 'edit', webUrl: 'https://example.com/s/1', '@libre.graph.displayName': 'Link'},
            hasPassword: true,
        } as Permission;

        expect(isLinkPermission(permission)).toBe(true);
        expect(toLinkShare(permission)).toMatchObject({
            id: 'p1',
            shareType: 3,
            displayName: 'Link',
            hasPassword: true,
            type: 'edit',
            webUrl: 'https://example.com/s/1',
        });
    });

    test('a group grant maps to a group collaborator share', () => {
        const permission = {
            id: 'p2',
            roles: ['viewer'],
            grantedToV2: {group: {id: 'g1', displayName: 'Team'}},
        } as Permission;

        expect(toCollaboratorShare(permission)).toMatchObject({
            id: 'p2',
            shareType: 1,
            sharedWith: {id: 'g1', displayName: 'Team'},
            roles: ['viewer'],
        });
    });

    test('a permission without an identity has no collaborator share', () => {
        expect(toCollaboratorShare({id: 'p3'} as Permission)).toBeUndefined();
    });
});
