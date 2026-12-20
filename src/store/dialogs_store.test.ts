import {Screens} from '@/constants';
import {
    confirm,
    currentRequest,
    openDialogRoute,
    prompt,
    settle,
    settleDialogRoute,
    showAlert,
} from '@/store/dialogs_store';
import {navigateToScreen} from '@/utils/navigation';
import {getLastCall} from '@test/mock_helpers';

jest.mock('@/utils/navigation', () => ({
    navigateToScreen: jest.fn(),
}));

describe('dialogs_store', () => {
    afterEach(() => {
        // The store keeps one pending request in module state; resolve it so
        // the next test starts from a clean slate.
        settle(currentRequest()?.id, null);
    });

    it('opens the dialog route and resolves with the value handed to settle', async () => {
        const answer = prompt('Name', 'initial');

        expect(navigateToScreen).toHaveBeenCalledWith(Screens.DIALOG);
        expect(currentRequest()).toMatchObject({title: 'Name', input: true, initial: 'initial'});

        settle(currentRequest()?.id, 'typed');

        await expect(answer).resolves.toBe('typed');
        expect(currentRequest()).toBeNull();
    });

    it('confirm is true only when the dialog is answered', async () => {
        const answered = confirm('Delete?');
        settle(currentRequest()?.id, 'ok');
        await expect(answered).resolves.toBe(true);

        const dismissed = confirm('Delete?');
        settle(currentRequest()?.id, null);
        await expect(dismissed).resolves.toBe(false);
    });

    it('showAlert resolves with the chosen response id', async () => {
        const response = showAlert({
            heading: 'Heading',
            responses: [
                {id: 'cancel', label: 'Cancel'},
                {id: 'discard', label: 'Discard'},
            ],
            closeResponse: 'cancel',
        });

        settle(currentRequest()?.id, 'discard');

        await expect(response).resolves.toBe('discard');
    });

    it('openDialogRoute navigates to the route and resolves via settleDialogRoute', async () => {
        (navigateToScreen as jest.Mock).mockReturnValue(true);

        const answer = openDialogRoute<string>(Screens.EDIT_GROUP, {groupId: 'g1'});

        const call = getLastCall(navigateToScreen as jest.Mock);
        expect(call[0]).toBe(Screens.EDIT_GROUP);
        expect(call[1]).toMatchObject({groupId: 'g1', dialogRequestId: expect.any(Number)});

        settleDialogRoute(call[1].dialogRequestId, 'from-route');
        settleDialogRoute(call[1].dialogRequestId, 'stale');

        await expect(answer).resolves.toBe('from-route');
    });

    it('a dialog opened over another one cancels the first with null', async () => {
        const first = prompt('First');
        const second = prompt('Second');

        await expect(first).resolves.toBeNull();

        settle(currentRequest()?.id, 'second');
        await expect(second).resolves.toBe('second');
    });

    it('ignores a settle for a request that is no longer pending', async () => {
        const first = prompt('First');
        const firstId = currentRequest()?.id;
        const second = prompt('Second');

        // The first was already cancelled by opening the second; settling its
        // id again must not resolve the second.
        settle(firstId, 'stale');
        expect(currentRequest()?.title).toBe('Second');

        settle(currentRequest()?.id, 'second');
        await expect(first).resolves.toBeNull();
        await expect(second).resolves.toBe('second');
    });

    it('settle with no id is a no-op', async () => {
        const answer = prompt('Name');
        settle(undefined, 'ignored');
        expect(currentRequest()?.title).toBe('Name');

        settle(currentRequest()?.id, 'kept');
        await expect(answer).resolves.toBe('kept');
    });
});
