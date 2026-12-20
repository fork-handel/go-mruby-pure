import path from 'node:path';

import {registerMobileApi} from '../cucumber/agent-device';

registerMobileApi({
    platform: 'ios',
    flakeTarget: '#ios',
    bundleId: 'fm.plaat.app',
    deviceEnv: 'IOS_SIMULATOR',
    defaultDevice: 'iPad Pro 13-inch (M5)',
    appPath(buildType: string) {
        // Output of test/e2e/ios/build.sh (-derivedDataPath ios/build).
        const configuration = buildType === 'release' ? 'Release' : 'Debug';
        const root = path.resolve(__dirname, '../../..');
        return path.join(root, `ios/build/Build/Products/${configuration}-iphonesimulator/plaatfm.app`);
    },
});
