const {getDefaultConfig} = require('expo/metro-config');
const {withUniwindConfig} = require('uniwind/metro');
const path = require('node:path');

const config = getDefaultConfig(__dirname);

const UI = path.resolve(__dirname, '../../packages/ui');
config.watchFolders = [...(config.watchFolders ?? []), UI, path.resolve(__dirname, '../../assets')];

// expo-sqlite's web build loads SQLite as a .wasm asset.
config.resolver.assetExts = [...config.resolver.assetExts, 'wasm'];

// WatermelonDB's SQLiteAdapter runs its JS driver on web (the one it uses under Node).
// Swap sqlite-node/Database.js (better-sqlite3) for our expo-sqlite wasm backend.
const watermelonSqliteDriver = path.join('adapters', 'sqlite', 'sqlite-node', 'DatabaseDriver.js');
const webSqliteDatabase = path.resolve(__dirname, 'database/sqlite-web/Database.web.ts');

const resolveRequest = config.resolver.resolveRequest;
config.resolver.resolveRequest = (context, name, platform) => {
    const resolve = (ctx, request) => (resolveRequest ?? ctx.resolveRequest)(ctx, request, platform);
    if (platform === 'web' && name === './Database' && context.originModulePath.endsWith(watermelonSqliteDriver)) {
        return {type: 'sourceFile', filePath: webSqliteDatabase};
    }
    if (name === '@plaatfm/ui' || name.startsWith('@plaatfm/ui/')) {
        return resolve(context, path.join(UI, name.slice('@plaatfm/ui'.length)));
    }
    const bare = !name.startsWith('.') && !path.isAbsolute(name);
    if (bare && context.originModulePath.startsWith(UI + path.sep)) {
        return resolve(
            {
                ...context,
                originModulePath: path.join(__dirname, 'index.js'),
            },
            name,
        );
    }
    return resolve(context, name);
};

// expo-sqlite's web build blocks on SharedArrayBuffer, which requires cross-origin isolation.
const enhanceMiddleware = config.server?.enhanceMiddleware;
config.server = {
    ...config.server,
    enhanceMiddleware: (metroMiddleware, metroServer) => {
        const handler = enhanceMiddleware ? enhanceMiddleware(metroMiddleware, metroServer) : metroMiddleware;
        return (req, res, next) => {
            res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
            res.setHeader('Cross-Origin-Embedder-Policy', 'credentialless');
            return handler(req, res, next);
        };
    },
};

module.exports = withUniwindConfig(config, {
    cssEntryFile: './global.css',
    dtsFile: './uniwind-types.d.ts',
});
