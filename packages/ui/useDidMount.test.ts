import {renderHook, act} from '@testing-library/react-native';

import useDidMount from '@plaatfm/ui/useDidMount';

// @testing-library/react-native 14 renders (and therefore flushes effects)
// asynchronously, so every render/rerender/unmount is awaited here.
describe('useDidMount', () => {
    test('should call callback on mount', async () => {
        const callback = jest.fn();
        await renderHook(() => useDidMount(callback));

        expect(callback).toHaveBeenCalledTimes(1);
    });

    test('should not call callback on re-renders', async () => {
        const callback = jest.fn();
        const {rerender} = await renderHook(() => useDidMount(callback));

        expect(callback).toHaveBeenCalledTimes(1);

        await act(async () => {
            await rerender(undefined);
        });

        expect(callback).toHaveBeenCalledTimes(1);

        await act(async () => {
            await rerender(undefined);
        });

        expect(callback).toHaveBeenCalledTimes(1);
    });

    test('should not call cleanup function on unmount when callback returns one', async () => {
        const cleanup = jest.fn();
        const callback = jest.fn(() => cleanup);
        const {unmount} = await renderHook(() => useDidMount(callback));

        expect(callback).toHaveBeenCalledTimes(1);
        expect(cleanup).not.toHaveBeenCalled();

        await act(async () => {
            await unmount();
        });

        expect(cleanup).toHaveBeenCalledTimes(1);
    });

    test('should not throw when callback returns undefined', async () => {
        const callback = jest.fn(() => undefined);
        await expect(renderHook(() => useDidMount(callback))).resolves.toBeDefined();
        expect(callback).toHaveBeenCalledTimes(1);
    });
});
