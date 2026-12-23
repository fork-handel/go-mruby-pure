import {execFile} from 'node:child_process';
import path from 'node:path';
import {promisify} from 'node:util';

import {registerMobileApi} from '../cucumber/agent-device';

const run = promisify(execFile);
const root = path.resolve(__dirname, '../../..');
// The local server's dev root CA (Caddy on https://opencloud.localhost).
const SERVER_CERT = path.join(root, 'server/docker/caddy-root.crt');
const adb = (...args: string[]) => run('adb', args);

registerMobileApi({
    platform: 'android',
    flakeTarget: '#android',
    bundleId: 'fm.plaat.app',
    deviceEnv: 'ANDROID_AVD',
    defaultDevice: 'Pixel_Tablet_API_35',
    appPath(buildType: string) {
        // Output of test/e2e/android/build.sh (assembleDebug/assembleRelease).
        return buildType === 'release'
            ? path.join(root, 'android/app/build/outputs/apk/release/app-release.apk')
            : path.join(root, 'android/app/build/outputs/apk/debug/app-debug.apk');
    },
    async prepareDevice() {
        // Writing the user CA store and Chrome's flags file needs root: a google_apis
        // emulator image allows it (a Play Store image does not).
        await adb('root');
        await adb('wait-for-device');

        // Trust the server's certificate as a user CA, for the app ("Could not connect to
        // opencloud.localhost") and for Chrome, which shows the sign-in page. The store names each
        // certificate by its OpenSSL subject_hash_old.
        const {stdout} = await run('openssl', ['x509', '-in', SERVER_CERT, '-noout', '-subject_hash_old']);
        const dir = '/data/misc/user/0/cacerts-added';
        const file = `${dir}/${stdout.trim()}.0`;
        await adb('shell', 'mkdir', '-p', dir);
        await adb('push', SERVER_CERT, file);
        await adb('shell', `chown system:system ${file} && chmod 644 ${file} && restorecon -R ${dir}`);

        // A fresh Chrome opens its "Welcome to Chrome" screen over the sign-in custom tab.
        // Chrome reads this flags file when it is the debug app.
        await adb(
            'shell',
            'echo "_ --disable-fre --no-default-browser-check --no-first-run" > /data/local/tmp/chrome-command-line',
        );
        await adb('shell', 'am', 'set-debug-app', '--persistent', 'com.android.chrome');
        await adb('shell', 'am', 'force-stop', 'com.android.chrome');

        // The emulator renders in software; at the tablet's 2560x1600 the app and Chrome freeze
        // for seconds (ANRs). A quarter of the pixels at half the density is the same
        // 1280x800dp screen, so the layout is unchanged.
        await adb('shell', 'wm', 'size', '1280x800');
        await adb('shell', 'wm', 'density', '160');

        // On a landscape tablet Android letterboxes the app and opens its "See and do more"
        // tip over it on launch.
        await adb('shell', 'cmd', 'window', 'set-letterbox-style', '--isEducationEnabled', 'false');

        // `adb root` restarts adbd, which drops port reverses: the server the app signs in to
        // (Metro's is forwarded again by agent-device's open).
        await adb('reverse', 'tcp:443', 'tcp:443');
    },
    // The app's document picker is Android's DocumentsUI, opening on Recent. The file goes
    // into Download and is chosen from there; its row's label is "<name>, <size>, <time>".
    async pickFile(filePath, call) {
        const name = path.basename(filePath);
        await adb('push', filePath, `/sdcard/Download/${name}`);
        await call('wait', {selector: 'label="Show roots"', timeoutMs: 15_000});
        // DocumentsUI reopens in the folder last picked from, so Download may already be showing
        // (and "Downloads" then also names the title, not only the roots entry).
        const inDownloads = await call('find', {query: name, locator: 'label', action: 'exists'}).then(
            () => true,
            () => false,
        );
        if (!inDownloads) {
            await call('press', {selector: 'label="Show roots"', settle: true});
            await call('press', {selector: 'label="Downloads"', settle: true});
        }
        await call('find', {query: name, locator: 'label', first: true, action: 'click', timeoutMs: 15_000});
    },
});
