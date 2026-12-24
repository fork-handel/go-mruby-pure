import {Redirect, type Href} from 'expo-router';
import {useEffect, useState} from 'react';

import {determineInitialExpoRoute, type ExpoRouterLaunchResult} from '@plaatfm/core/auth/launch';
import {logDebug} from '@plaatfm/core/utils/log';
import {propsToParams} from '@plaatfm/core/utils/route_params';

export default function RootIndex() {
    const [launchResult, setLaunchResult] = useState<ExpoRouterLaunchResult | null>(null);

    useEffect(() => {
        async function initializeLaunch() {
            const result = await determineInitialExpoRoute();
            logDebug('RootIndex: initial route', result.route);
            setLaunchResult(result);
        }

        initializeLaunch();
    }, []);

    if (!launchResult) {
        return null; // Still determining initial route
    }

    // Redirect to the determined route with params
    const href: Href = {pathname: launchResult.route, params: propsToParams(launchResult.params)};
    return <Redirect href={href} />;
}
