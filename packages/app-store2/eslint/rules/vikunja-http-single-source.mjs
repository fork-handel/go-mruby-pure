import {filenameOf, isTestFile} from './_shared.mjs';

// One Vikunja HTTP doorway: `client/tasks/api.ts`.
//
//  - The client (`client/tasks/api.ts`, the `vikunja()` factory) owns user API
//    calls. The server's OpenID callback handshake is the one exception.
//    Other backends (WOPI, Matrix) keep their own clients under `client/`.
//  - UI files (`app/`, `components/`, `screens/`, `hooks/`) never import the
//    `vikunja` factory (or call `/api/v2` URLs) directly: they call a remote
//    command in `commands/remote/`, which receives the client. Type-only
//    imports of the `Api`/`Task` types stay legal everywhere.
const UI_FILE = /^(?:app|components|screens|hooks)\//;
const CLIENT_SOURCE = /(?:^|\/)client\/tasks\/api$/;
const NETWORK_MANAGER = /(?:^|\/)managers\/network_manager$/;
const VIKUNJA_PATH = '/api/v2';

function containsVikunjaPath(node) {
    if (!node || typeof node !== 'object') return false;
    if (Array.isArray(node)) return node.some(containsVikunjaPath);
    if (node.type === 'Literal' && typeof node.value === 'string' && node.value.includes(VIKUNJA_PATH)) return true;
    if (node.type === 'TemplateLiteral') {
        return node.quasis.some((q) => (q.value.cooked ?? q.value.raw ?? '').includes(VIKUNJA_PATH));
    }
    return false;
}

function isServerOpenIdCallback(relative, node) {
    if (relative !== 'src/middleware.ts') return false;
    const url = node.arguments[0];
    if (url?.type !== 'TemplateLiteral' || url.expressions.length !== 2) {
        return false;
    }
    if (
        url.expressions[0]?.name !== 'VIKUNJA_URL' ||
        url.expressions[1]?.name !== 'VIKUNJA_PROVIDER' ||
        url.quasis[1]?.value.cooked !== '/api/v2/auth/openid/' ||
        url.quasis[2]?.value.cooked !== '/callback'
    )
        return false;
    const options = node.arguments[1];
    if (options?.type !== 'ObjectExpression') return false;
    return options.properties.some(
        (property) =>
            property.type === 'Property' &&
            (property.key?.name ?? property.key?.value) === 'method' &&
            property.value?.value === 'POST',
    );
}

export default {
    meta: {
        type: 'problem',
        docs: {
            description:
                'Vikunja HTTP goes through client/tasks/api.ts only: UI (app/components/screens/hooks) calls commands/remote/*, never the vikunja factory, NetworkManager, or /api/v2 URLs directly',
        },
        schema: [],
        messages: {
            uiUsesClient:
                'UI uses commands, not `{{source}}` directly. Move this into a remote command (`@/commands/remote/…`, which resolves the client via NetworkManager) and call that. (Type-only imports of Api/Task types are fine.)',
            directVikunjaFetch:
                'Only `client/tasks/api.ts` may call the Vikunja `/api/v2` endpoints. Move this fetch into the client and reach it through a remote command.',
        },
    },

    create(context) {
        const relative = filenameOf(context);
        if (isTestFile(relative)) return {};
        const isClient = relative === 'client/tasks/api.ts';
        const isUI = UI_FILE.test(relative);

        return {
            ImportDeclaration(node) {
                if (node.importKind === 'type') return;
                const source = node.source?.value;
                if (typeof source !== 'string') return;
                if (!(CLIENT_SOURCE.test(source) || NETWORK_MANAGER.test(source))) {
                    return;
                }
                if (!isUI) return;
                for (const specifier of node.specifiers) {
                    if (specifier.importKind === 'type') continue;
                    context.report({
                        node: specifier,
                        messageId: 'uiUsesClient',
                        data: {source},
                    });
                }
            },

            CallExpression(node) {
                if (isClient) return;
                if (node.callee?.type !== 'Identifier' || node.callee.name !== 'fetch') return;
                if (containsVikunjaPath(node.arguments[0]) && !isServerOpenIdCallback(relative, node)) {
                    context.report({node, messageId: 'directVikunjaFetch'});
                }
            },
        };
    },
};
