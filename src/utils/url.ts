import {Linking} from 'react-native';

export function isSecureUrl(url: string): boolean {
    return /^(https|wss):\/\//i.test(url);
}

/** refs/mattermost-mobile `tryOpenURL`: open externally, reporting failure. */
export function tryOpenURL(
    url: string,
    onError: (error: unknown) => void = () => undefined,
    onSuccess: () => void = () => undefined,
) {
    Linking.openURL(url).then(onSuccess).catch(onError);
}

export function cleanUrlForLogging(baseUrl: string, apiUrl: string): string {
    let url = apiUrl;

    // Trim the host name
    if (url.startsWith(baseUrl)) {
        url = url.substring(baseUrl.length);
    }

    // Filter the query string
    const index = url.indexOf('?');
    if (index !== -1) {
        url = url.substring(0, index);
    }

    // A non-exhaustive whitelist to exclude parts of the URL that are unimportant (eg IDs) or may be sentsitive
    // (eg email addresses). We prefer filtering out fields that aren't recognized because there should generally
    // be enough left over for debugging.
    //
    // Note that new API routes don't need to be added here since this shouldn't be happening for newly added routes.
    const whitelist = new Set([
        'api',
        'v4',
        'users',
        'teams',
        'scheme',
        'name',
        'members',
        'channels',
        'posts',
        'reactions',
        'commands',
        'files',
        'preferences',
        'hooks',
        'incoming',
        'outgoing',
        'oauth',
        'apps',
        'emoji',
        'brand',
        'image',
        'data_retention',
        'jobs',
        'plugins',
        'roles',
        'system',
        'timezones',
        'schemes',
        'redirect_location',
        'patch',
        'mfa',
        'password',
        'reset',
        'send',
        'active',
        'verify',
        'terms_of_service',
        'login',
        'logout',
        'ids',
        'usernames',
        'me',
        'username',
        'email',
        'default',
        'sessions',
        'revoke',
        'all',
        'device',
        'status',
        'search',
        'switch',
        'authorized',
        'authorize',
        'deauthorize',
        'tokens',
        'disable',
        'enable',
        'exists',
        'unread',
        'invite',
        'batch',
        'stats',
        'import',
        'schemeRoles',
        'direct',
        'group',
        'convert',
        'view',
        'search_autocomplete',
        'thread',
        'info',
        'flagged',
        'pinned',
        'pin',
        'unpin',
        'opengraph',
        'actions',
        'thumbnail',
        'preview',
        'link',
        'delete',
        'logs',
        'ping',
        'config',
        'client',
        'license',
        'websocket',
        'webrtc',
        'token',
        'regen_token',
        'autocomplete',
        'execute',
        'regen_secret',
        'policy',
        'type',
        'cancel',
        'reload',
        'environment',
        's3_test',
        'file',
        'caches',
        'invalidate',
        'database',
        'recycle',
        'compliance',
        'reports',
        'cluster',
        'ldap',
        'test',
        'sync',
        'saml',
        'certificate',
        'public',
        'private',
        'idp',
        'elasticsearch',
        'purge_indexes',
        'analytics',
        'old',
        'webapp',
        'fake',

        // OpenCloud
        'graph',
        'v1.0',
        'v1beta1',
        'drives',
        'items',
        'root',
        'children',
        'permissions',
        'createLink',
        'setPassword',
        'applications',
        'groups',
        '$ref',
        'photo',
        '$value',
        'extensions',
        'org.libregraph',
        'guestLinks',
        'renew',
        'ocs',
        'v1.php',
        'v2.php',
        'cloud',
        'capabilities',
        'notifications',
        'sse',
        'v0',
        'v1',
        'settings',
        'roles-list',
        'remote.php',
        'dav',
        'spaces',
        'trash-bin',
        'public-files',
        'meta',
        'app',
        'open',
        'archiver',
        'sciencemesh',
    ]);

    // Everything below these is an id, a link token or a file path, and a folder may share its name with a route
    const userContentRoots = new Set(['spaces', 'public-files', 'trash-bin', 'meta']);
    let isDav = false;
    let isUserContent = false;

    url = url
        .split('/')
        .map((part) => {
            if (part !== '' && (isUserContent || !whitelist.has(part))) {
                return '<filtered>';
            }

            isUserContent = isUserContent || (isDav && userContentRoots.has(part));
            isDav = isDav || part === 'dav';
            return part;
        })
        .join('/');

    if (index !== -1) {
        // Add this on afterwards since it wouldn't pass the whitelist
        url += '?<filtered>';
    }

    return url;
}
