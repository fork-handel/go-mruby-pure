const path = require('path');

const root = path.resolve(__dirname, '../../..');

const app = (name, script) => ({
    name,
    script: path.join(root, 'bin', script),
    interpreter: 'none',
    cwd: root,
    autorestart: true,
    max_restarts: 10,
    exp_backoff_restart_delay: 200,
    kill_timeout: 5000,
});

module.exports = {
    apps: [
        {...app('metro-android', 'dev-metro'), env: {NODE_ENV: 'development', E2E_PLATFORM: 'android'}},
        app('emulator-android', 'dev-android'),
        {...app('pepperoni-android', 'dev-pepperoni'), env: {E2E_PLATFORM: 'android'}},
    ],
};
