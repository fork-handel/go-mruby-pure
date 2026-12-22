import {router} from 'expo-router';
import {act, renderRouter} from 'expo-router/testing-library';

import HomeIndex from '@/app/(logged_in)/(home)/index';
import {Screens} from '@plaatfm/core/constants';
import {usePropsFromParams} from '@/hooks/props_from_params';
import {navigateToScreen, updateParams} from '@plaatfm/core/utils/navigation';
import {disableFakeTimers} from '@test/timer_helpers';
import {propsToParams} from '@plaatfm/core/utils/route_params';

// The contract from mattermost-mobile's
// `app/screens/navigation.expo_router.test.tsx`: Expo Router URI-decodes params
// more than once between push and useLocalSearchParams, so the encode/decode
// pair must preserve percent-encoded sequences.
jest.mock('expo-router/build/testing-library/expect', () => ({}));

const props = {
    password: 'Fall%2025!',
    loginId: 'user%40example.com',
    escaped: '\\%41',
    nested: {values: ['%24%24', '50%off', '%E0%A4%A']},
};

describe('route params through Expo Router', () => {
    let received: Record<string, unknown> | undefined;

    const Probe = () => {
        received = usePropsFromParams<Record<string, unknown>>();
        return null;
    };

    const routes = {
        index: () => null,
        [`(logged_out)/${Screens.SERVER}`]: Probe,
        '(logged_in)/(home)/index': HomeIndex,
        '(logged_in)/(home)/files/spaces/personal': Probe,
    };

    beforeEach(() => {
        received = undefined;
    });

    afterEach(() => {
        disableFakeTimers();
    });

    it('preserves percent-encoded sequences when pushing a screen', async () => {
        await renderRouter(routes);

        await act(async () => {
            navigateToScreen(Screens.SERVER, props);
        });

        expect(received).toEqual(props);
    });

    it('preserves percent-encoded sequences when updating params', async () => {
        await renderRouter(routes);

        await act(async () => {
            navigateToScreen(Screens.SERVER, {});
        });
        await act(async () => {
            updateParams(props);
        });

        expect(received).toEqual(props);
    });

    it('preserves percent-encoded sequences through the home redirect', async () => {
        await renderRouter(routes);

        await act(async () => {
            router.replace({pathname: '/(logged_in)/(home)', params: propsToParams(props)});
        });

        expect(received).toEqual(props);
    });
});
