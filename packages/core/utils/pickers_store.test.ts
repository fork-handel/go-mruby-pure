import {getPickerRequest, getPickerState, pickLocation, settlePicker, subject} from '@plaatfm/core/utils/pickers_store';

describe('pickers_store', () => {
    beforeEach(() => {
        // Reset state and any pending resolver by settling with null
        settlePicker(null);
        // Ensure clean
        subject.next({request: null});
    });

    it('starts with no request', () => {
        expect(getPickerState()).toEqual({request: null});
        expect(getPickerRequest()).toBeNull();
    });

    it('pickLocation sets a location request and resolves on settle', async () => {
        const promise = pickLocation('drive-1', '/initial', 'Select');
        expect(getPickerRequest()).toEqual({
            kind: 'location',
            driveId: 'drive-1',
            initialPath: '/initial',
            submitButtonTitle: 'Select',
        });
        settlePicker('/chosen');
        await expect(promise).resolves.toBe('/chosen');
        expect(getPickerRequest()).toBeNull();
    });

    it('settlePicker with null cancels', async () => {
        const promise = pickLocation('drive-1', '/');
        settlePicker(null);
        await expect(promise).resolves.toBeNull();
        expect(getPickerRequest()).toBeNull();
    });

    it('opening a new picker cancels the previous one (resolves null)', async () => {
        const first = pickLocation('drive-1', '/a');
        const second = pickLocation('drive-2', '/b');
        await expect(first).resolves.toBeNull();
        expect(getPickerRequest()).toEqual({kind: 'location', driveId: 'drive-2', initialPath: '/b'});
        settlePicker('/b/chosen');
        await expect(second).resolves.toBe('/b/chosen');
    });
});
