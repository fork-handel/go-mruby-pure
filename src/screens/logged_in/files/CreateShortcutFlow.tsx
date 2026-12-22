import {Screens} from '@plaatfm/core/constants';
import {openDialogRoute} from '@plaatfm/core/utils/dialogs_store';

/**
 * Opens the create-shortcut dialog route and resolves the name/URL the user
 * entered, or null on cancel. No search endpoint exists yet (see the modal's
 * own header comment), so `searchResults` stays empty — pick-a-target is just
 * "type a URL" until a resource search endpoint lands.
 */
export function createShortcutFlow(props: {
    driveId: string;
    path: string;
}): Promise<{name: string; url: string} | null> {
    return openDialogRoute(Screens.CREATE_SHORTCUT, props);
}
