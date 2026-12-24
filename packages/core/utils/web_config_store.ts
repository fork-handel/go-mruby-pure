import {BehaviorSubject} from 'rxjs';

/**
 * The server's `config.json` `options` block -- OpenCloud's own switches for
 * the web client, which it fills from `WEB_OPTION_*`. Only what we read is
 * declared; the file carries more.
 *
 * Category B (process-local app config), server-scoped: keyed by `serverUrl`
 * like refs/mattermost-mobile/app/store/team_load_store.ts, so one server's
 * config can never overwrite another's. Same BehaviorSubject discipline: every
 * change is a `next()` with immutable state.
 * Read it in React through `useWebConfig(serverUrl)` (src/hooks/web_config.ts).
 */
export type WebConfigState = {
    /** `WEB_OPTION_YJS_SERVER_URL`. Empty disables collaborative editing. */
    yjsServerUrl: string;

    /** `WEB_OPTION_COPILOT_RUNTIME_URL`. Empty disables the copilot. */
    copilotRuntimeUrl: string;
};

const DEFAULT_STATE: WebConfigState = {yjsServerUrl: '', copilotRuntimeUrl: ''};

const subjects: {[serverUrl: string]: BehaviorSubject<WebConfigState>} = {};

export const getWebConfigSubject = (serverUrl: string) => {
    if (!subjects[serverUrl]) {
        subjects[serverUrl] = new BehaviorSubject(DEFAULT_STATE);
    }
    return subjects[serverUrl];
};

export const getWebConfig = (serverUrl: string) => getWebConfigSubject(serverUrl).value;

export function setWebConfig(serverUrl: string, next: Partial<WebConfigState>) {
    const subject = getWebConfigSubject(serverUrl);
    const prev = subject.value;
    const merged = {...prev, ...next};
    if (merged.yjsServerUrl === prev.yjsServerUrl && merged.copilotRuntimeUrl === prev.copilotRuntimeUrl) {
        return;
    }
    subject.next(merged);
}

/** Fetched once at boot, before anything asks whether collaboration is on. */
export async function loadWebConfig(serverUrl: string) {
    if (!serverUrl) {
        return;
    }
    try {
        const {getOrCreateAPIClient} = await import('@plaatfm/core/client/network_client');
        const {client} = await getOrCreateAPIClient(serverUrl);
        const res = typeof (client as any).request === 'function'
            ? await (client as any).request('/config.json', 'GET', {headers: {accept: 'application/json'}})
            : await (client as any).get('/config.json', {headers: {accept: 'application/json'}});
        const options = (((res.data as any)?.options ?? {}) as Partial<WebConfigState>);
        setWebConfig(serverUrl, {
            yjsServerUrl: options.yjsServerUrl ?? '',
            copilotRuntimeUrl: options.copilotRuntimeUrl ?? '',
        });
    } catch {
        // An unreachable config.json leaves every option at its default: local-only
        // editing, and no copilot.
        setWebConfig(serverUrl, DEFAULT_STATE);
    }
}
