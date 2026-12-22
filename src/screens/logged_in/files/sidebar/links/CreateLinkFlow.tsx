import type {LinkType} from '@plaatfm/core/client/rest/types';
import type {LinkTypeOption} from '@/screens/logged_in/modals/CreateLinkModal';
import {Screens} from '@plaatfm/core/constants';
import {openDialogRoute} from '@plaatfm/core/utils/dialogs_store';

export type LinkCreateOptions = {type: LinkType; password?: string; expirationDateTime?: string};

/** Static mirror of links/ListItem.tsx's LINK_TYPE_LABELS — createLink has no endpoint to list these. */
export const LINK_TYPE_OPTIONS: LinkTypeOption[] = [
    {type: 'view', displayName: 'View', description: 'Recipients can view and download contents.', icon: 'eye'},
    {
        type: 'edit',
        displayName: 'Can edit',
        description: 'Recipients can view, download, edit, delete and upload contents.',
        icon: 'pencil',
    },
    {
        type: 'upload',
        displayName: 'Can upload',
        description: 'Recipients can upload but existing contents are not revealed.',
        icon: 'upload',
    },
    {type: 'createOnly', displayName: 'File request', description: 'Recipients can only upload.', icon: 'inbox'},
    {
        type: 'blocksDownload',
        displayName: 'Secure view',
        description: 'Recipients can view but not download.',
        icon: 'lock',
    },
    {
        type: 'internal',
        displayName: 'Internal',
        description: 'Only people with access can use this link.',
        icon: 'house',
    },
];

/**
 * Opens the create-link dialog route and resolves the chosen
 * type/password/expiry, or null on cancel. The password field doubles as
 * the "set a link password" flow and the expiry field is the plain
 * `YYYY-MM-DD` input the modal already carries — see its own header
 * comment for why there's no date-picker widget here.
 */
export function createLinkFlow(resourceCount = 1): Promise<LinkCreateOptions | null> {
    return openDialogRoute(Screens.CREATE_LINK, {resourceCount});
}
