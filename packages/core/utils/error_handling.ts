// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {reloadAppAsync} from 'expo';
import {Alert, Platform} from 'react-native';

import {logError} from '@plaatfm/core/utils/log';

type ErrorUtilsGlobal = {
    setGlobalHandler: (handler: (error: unknown, isFatal: boolean) => void) => void;
};

declare const ErrorUtils: ErrorUtilsGlobal;

class JavascriptAndNativeErrorHandlerSingleton {
    initializeErrorHandling = () => {
        if (Platform.OS === 'web') {
            (globalThis as {ErrorUtils?: ErrorUtilsGlobal}).ErrorUtils?.setGlobalHandler(this.errorHandler);
        } else {
            ErrorUtils.setGlobalHandler(this.errorHandler);
        }
    };

    errorHandler = (e: unknown, isFatal: boolean) => {
        logError('Handling Javascript error', e, isFatal);

        if (!__DEV__ && isFatal && e instanceof Error) {
            Alert.alert(
                'Unexpected error occurred',
                '\nTap relaunch to open the app again. After restart, you can report the problem from the settings menu.\n' +
                    `\n\n${e.message}\n\n${e.stack}`,
                [
                    {
                        text: 'Relaunch',
                        onPress: () => reloadAppAsync('Fatal error recovery'),
                    },
                ],
                {cancelable: false},
            );
        }
    };
}

const JavascriptAndNativeErrorHandler = new JavascriptAndNativeErrorHandlerSingleton();
export default JavascriptAndNativeErrorHandler;
