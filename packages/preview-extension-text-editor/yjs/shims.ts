import {ref} from '@vue/reactivity';

import {getServerCredentials} from '@plaatfm/core/utils/credentials';
import {subscribeActiveServers} from '@plaatfm/core/database/subscription/servers';
import {getWebConfig} from '@plaatfm/core/utils/web_config_store';

/**
 * What useYjsSession.ts reaches for outside itself. The file is a verbatim
 * copy of web-pkg/src/composables/yjs/useYjsSession.ts so it stays diffable
 * against upstream, and its three outside dependencies are answered here
 * rather than by editing it.
 *
 * Its reactivity is Vue's, which `@vue/reactivity` provides on its own -- the
 * package is the framework-agnostic half of Vue, so nothing here drags in a
 * second UI framework.
 */

/** vue3-gettext's `useGettext`. This port has no gettext runtime; labels are plain. */
export const useGettext = () => ({$gettext: (msgid: string) => msgid});

let activeServerUrl = '';
const accessToken = ref('');
let refreshGeneration = 0;
let refreshInFlight: {serverUrl: string; generation: number} | undefined;

const refresh = (force = false) => {
    const serverUrl = activeServerUrl;
    if (!serverUrl) {
        return;
    }
    if (!force && refreshInFlight?.serverUrl === serverUrl) {
        return;
    }
    const generation = ++refreshGeneration;
    refreshInFlight = {serverUrl, generation};
    void getServerCredentials(serverUrl)
        .then((credential) => {
            if (activeServerUrl !== serverUrl || generation !== refreshGeneration) {
                return;
            }
            accessToken.value = credential?.token || '';
        })
        .catch(() => undefined)
        .finally(() => {
            if (refreshInFlight?.generation === generation) {
                refreshInFlight = undefined;
            }
        });
};

const subscription = subscribeActiveServers?.((servers) => {
    const active = servers
        .filter((server) => server.lastActiveAt > 0)
        .sort((a, b) => b.lastActiveAt - a.lastActiveAt)[0];
    const next = active?.url || '';
    if (next !== activeServerUrl) {
        activeServerUrl = next;
        accessToken.value = '';
    }
    // Force a re-read on server change / activation (e.g. after token rotation
    // persisted new credentials and then switched). Stale completions are
    // ignored by the serverUrl/generation check inside refresh().
    refresh(true);
});
void subscription;

/** The three store fields the session reads, as reactive getters. */
export const useAuthStore = () => ({
    get accessToken() {
        // Re-read from keychain so rotated tokens are picked up (R1: long-lived
        // holders must not cache the React/session value). Backed by a Vue ref so
        // useYjsSession's computeds re-evaluate when the async read resolves.
        refresh();
        return accessToken.value;
    },
    // A public-link visitor stays local: the Yjs server authenticates user
    // bearer tokens against Graph /me and knows nothing about link tokens.
    get publicLinkContextReady() {
        return false;
    },
});

export const useConfigStore = () => ({
    options: {
        get yjsServerUrl() {
            return getWebConfig(activeServerUrl).yjsServerUrl || undefined;
        },
    },
});
