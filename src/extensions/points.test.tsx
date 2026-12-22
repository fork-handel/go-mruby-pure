jest.mock('@plaatfm/core/lib/traces', () => ({
    startTrace: jest.fn(),
    trace: jest.fn((_name: string, _meta: unknown, fn: () => void) => fn()),
}));

jest.mock('@plaatfm/ui/debug', () => ({
    debug: () => jest.fn(),
}));

import {act, renderHook} from '@testing-library/react-native';
import React from 'react';

import {APP_RUNTIME_HEADER_APP_MENU} from '@plaatfm/extension-system/extension-points';
import {useExtensionPoint} from '@/extensions/points';
import {registerExtension} from '@plaatfm/extension-system/extension-types';
import {wrapperWithEverything} from '@test/render_helper';
import {resetRouteState, setRoute} from '@plaatfm/core/store/route_store';

import type {AppMenuItemExtension} from '@plaatfm/extension-system/extension-types';

const serverUrl = 'https://test.example';

const extension = (id: string, isVisible?: AppMenuItemExtension['isVisible']): AppMenuItemExtension => ({
    id,
    type: 'appMenuItem',
    extensionPointIds: [APP_RUNTIME_HEADER_APP_MENU],
    label: () => id,
    isVisible,
});

const wrapper = wrapperWithEverything({serverUrl});

describe('useExtensionPoint', () => {
    beforeEach(() => {
        resetRouteState();
        setRoute('/files');
    });

    it('does not re-render when a navigation change leaves the visible set unchanged', async () => {
        const unregister = registerExtension(
            extension('test.app', {context: 'app.navigation.route', startsWith: '/files'}),
        );
        let renders = 0;

        const {result} = await renderHook(() => {
            renders++;
            const {appMenuItem} = useExtensionPoint(APP_RUNTIME_HEADER_APP_MENU);
            return {appMenuItem};
        }, {wrapper});

        expect(result.current.appMenuItem).toHaveLength(1);
        const afterMount = renders;

        // A route change under the same prefix: the rule's verdict is the same,
        // so the snapshot string is unchanged and useSyncExternalStore must bail out.
        await act(async () => {
            setRoute('/files/other/path');
        });
        expect(renders).toBe(afterMount);

        // A route change that flips the rule hides the extension, so the
        // subscription must re-render.
        await act(async () => {
            setRoute('/settings');
        });
        expect(renders).toBeGreaterThan(afterMount);
        expect(result.current.appMenuItem).toHaveLength(0);

        unregister();
    });

    it('re-emits when an extension is registered after mount', async () => {
        const {result} = await renderHook(
            () => {
                const {appMenuItem} = useExtensionPoint(APP_RUNTIME_HEADER_APP_MENU);
                return {appMenuItem};
            },
            {wrapper},
        );

        expect(result.current.appMenuItem).toHaveLength(0);

        let unregister = () => {};
        await act(async () => {
            unregister = registerExtension(extension('late.app'));
        });

        expect(result.current.appMenuItem).toHaveLength(1);

        unregister();
    });
});
