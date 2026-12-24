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
        {...app('metro', 'dev-metro'), env: {NODE_ENV: 'development'}},
        {
            ...app('app-store1', 'dev-app-store1'),
            env: {
                PORT: '18002',
                BASE_URL: 'https://store1.localhost',
                WOPI_HOSTS: 'localhost',
                DENO_CERT: path.join(root, 'server/docker/caddy-root.crt'),
            },
        },
        {
            ...app('app-store2', 'dev-app-store2'),
            env: {
                PORT: '18003',
                BASE_URL: 'https://store2.localhost',
                WOPI_HOSTS: 'localhost',
                DENO_CERT: path.join(root, 'server/docker/caddy-root.crt'),
                OIDC_SIGNING_KEY_FILE: path.join(root, 'server/docker/oidc-signing.key'),
                WOPI_SECRET: 'dev-only-wopi-secret',
                OC_JWT_SECRET: 'dev-only-oc-jwt-secret',
                OIDC_CLIENT_SECRET: 'plaat-dev-secret',
                OPERATON_ADMIN: 'operaton-admin:Dev-only-Zx9-secret!',
                OPERATON_USER_SECRET: 'dev-only-operaton-user-secret',
                PROXY_ADMINS: 'admin',
                STALWART_ADMIN: 'admin:dev-only-stalwart-admin',
                NODE_RED_JWT_SECRET: 'dev-only-node-red-jwt-secret',
                MATRIX_JWT_SECRET: 'dev-only-matrix-jwt-secret',
                MATRIX_SERVER_NAME: 'matrix.localhost',
            },
        },
        app('browser', 'dev-browser'),
        {...app('pepperoni', 'dev-pepperoni'), env: {E2E_PLATFORM: 'web'}},
    ],
};
