import {handleHostMessage} from '@/utils/wopi/messages';
import type {Hooks, Store} from '@/types/wopi';

// per_document.idlesave_duration_secs / autosave_duration_secs of coolwsd.xml: a modified document is saved after this
// long without activity, and at the latest this long after the last save.
const IDLE_SAVE_INTERVAL = 30_000;
const AUTO_SAVE_INTERVAL = 300_000;

// storage.wopi.access_token.refresh_timeout_secs: how long the server waits for Reset_Access_Token.
const REFRESH_TIMEOUT = 60_000;

// The WOPI client, as Collabora Online is seen by the OpenCloud web host (opencloud-web: packages/web-app-external).
// The contract, taken from the Collabora Online sources (browser/src/map/handler/Map.WOPI.js,
// browser/src/app/Socket.ts, wsd/FileServer.cpp, wsd/wopi/WopiStorage.cpp):
//
//  * Launch: the host POSTs access_token, access_token_ttl, ui_defaults and css_variables (server/launch.js takes
//    them, makes the host calls and keeps the result as a session); the page is given the token and its ttl, as
//    Collabora's page is (window.accessToken, window.accessTokenTTL), and never sends a token or a WOPI URL back:
//    every call names its session.
//  * Host API: JSON {MessageId, SendTime, Values} over window.postMessage, sent to the parent only at
//    PostMessageOrigin, accepted only from an origin that Map.WOPI.js's _allowMessageOrigin accepts.
//  * Handshake: App_LoadingStatus Frame_Ready -> host answers Host_PostmessageReady -> we send
//    App_LoadingStatus Document_Loaded. Everything but UI tweaks / Close_Session / Get_User_State is
//    ignored until the host said ready.
//  * Tokens: App_TokenExpiring from 15 minutes before access_token_ttl (Socket.ts), App_TokenExpired when the
//    server's PutFile is refused, Reset_Access_Token -> resetaccesstoken, and the upload retried.
//  * Storage: LOCK on load (read-only if refused), PUT with
//    IsAutosave/IsExitSave/IsModifiedByUser, PUT_RELATIVE for Save As, UNLOCK on close. All made by server/.

export class Wopi {
    writable: boolean;
    modified = false;
    everModified = false;
    closed = false;
    /** The page's window.accessTokenTTL, a string, as Reset_Access_Token sets it: parseInt'd wherever it is used. */
    accessTokenTtl: string;
    notifySave = false; // Action_Save_Resp is only sent when the host asked (Notify)
    hostReady = false;
    appLoaded = false;
    disabledDefaults: Record<string, boolean> = {};
    timers: ReturnType<typeof setTimeout>[] = [];
    autoSaveTimer?: ReturnType<typeof setInterval>;
    /** When the last save was asked for or answered (DocumentBroker's SaveManager / StorageManager). */
    lastSaveAt = Date.now();
    lastEditAt = Date.now();
    saving = false;
    expiryTimeout?: ReturnType<typeof setTimeout>;
    expiryWarningCount = 0;
    refreshTimeout?: ReturnType<typeof setTimeout>;
    cachedGoodOrigin = '';
    allowedOrigins?: RegExp[];
    loadedAt = Date.now();
    lastActivity = Date.now();

    constructor(
        readonly store: Store,
        readonly hooks: Hooks,
    ) {
        this.writable = store.writable;
        this.accessTokenTtl = String(store.tokenTtl || '0');
    }

    get status() {
        return this.writable
            ? 'editing'
            : this.store.lockFailure
              ? `read only (${this.store.lockFailure})`
              : 'read only';
    }

    // ---- lifecycle ----
    /** Listens to the host, keeps the lock and the token alive, and says the frame is ready. */
    start() {
        const onMessage = (e: MessageEvent) => void this.onMessage(e);
        const onActivity = () => (this.lastActivity = Date.now());
        const onHide = () => this.leave();
        window.addEventListener('message', onMessage);
        window.addEventListener('pagehide', onHide);
        for (const ev of ['keydown', 'pointerdown', 'pointermove']) {
            window.addEventListener(ev, onActivity, {passive: true});
        }

        this.resetTokenExpiryTimer();
        this.autoSaveTimer = setInterval(() => this.autoSave(), 1000);
        // Frame_Ready: the host answers with Host_PostmessageReady.
        this.post('App_LoadingStatus', {
            Status: 'Frame_Ready',
            Features: {VersionStates: true},
        });

        return () => {
            window.removeEventListener('message', onMessage);
            window.removeEventListener('pagehide', onHide);
            for (const ev of ['keydown', 'pointerdown', 'pointermove']) {
                window.removeEventListener(ev, onActivity);
            }
            this.clearTimers();
        };
    }

    clearTimers() {
        for (const t of this.timers.splice(0)) clearTimeout(t);
        clearInterval(this.autoSaveTimer);
        clearTimeout(this.expiryTimeout);
        clearTimeout(this.refreshTimeout);
    }

    // ---- postMessage ----
    post(id: string, values: Record<string, unknown> | unknown[] = {}) {
        if (window.parent === window.self) return;
        if (id === 'Action_Save_Resp') {
            if (!this.notifySave) return; // Collabora filters unrequested save responses
            this.notifySave = false;
        }
        window.parent.postMessage(
            JSON.stringify({MessageId: id, SendTime: Date.now(), Values: values}),
            this.store.postMessageOrigin,
        );
    }

    /** Map.WOPI.js's _allowMessageOrigin: the parent, the frame ancestors the server computed, or an ancestor origin. */
    originAllowed(e: MessageEvent) {
        // e.origin === 'null' when sandboxed
        if (e.origin === 'null') return false;

        // cache - to avoid regexps.
        if (this.cachedGoodOrigin && this.cachedGoodOrigin === e.origin) {
            return true;
        }

        try {
            if (e.origin === (window.parent as Window & {origin?: string}).origin) {
                return true;
            }
        } catch {
            // security error de-referencing window.parent.origin.
        }

        // sent from the server
        if (!this.allowedOrigins && this.store.frameAncestors) {
            // convert to JS regexps from localhost:* to https*://localhost:.*
            this.allowedOrigins = this.store.frameAncestors
                .trim()
                .split(' ')
                .map((ancestor) => new RegExp(`^(http|https)://${ancestor.replace(/:\*/, ':?.*')}$`));
        }

        for (const allowed of this.allowedOrigins ?? []) {
            if (e.origin.match(allowed)) {
                this.cachedGoodOrigin = e.origin;
                return true;
            }
        }

        // chrome only
        if (location.ancestorOrigins?.contains(e.origin)) {
            this.cachedGoodOrigin = e.origin;
            return true;
        }

        return false;
    }

    // ---- the session ----
    /** The launch's session: the page names it, and the server calls the host with the session's own authorization. */
    get session() {
        return new URLSearchParams(location.search).get('s') ?? '';
    }

    async op(name: string, body: Record<string, unknown>) {
        const res = await fetch(`/wopi/${name}`, {
            method: 'POST',
            headers: {'content-type': 'application/json'},
            body: JSON.stringify({s: this.session, ...body}),
        });
        return res.json();
    }

    beacon(name: string, body: Record<string, unknown>) {
        navigator.sendBeacon(
            `/wopi/${name}`,
            new Blob([JSON.stringify({s: this.session, ...body})], {
                type: 'application/json',
            }),
        );
    }

    // ---- state ----
    setModified(m: boolean) {
        if (m === this.modified) return;
        this.modified = m;
        this.everModified = this.everModified || m;
        this.hooks.setStatus(m ? 'modified' : 'saved');
        this.post('Doc_ModifiedStatus', {Modified: m});
    }

    /** The app changed the file. */
    edited() {
        if (!this.writable) return;
        this.setModified(true);
        this.lastEditAt = Date.now();
    }

    /** DocumentBroker::autoSave, on every poll: idle for long enough, or too long since the last save. */
    autoSave() {
        if (!this.writable || !this.modified || this.saving || this.closed) return;
        const now = Date.now();
        const inactivity = now - this.lastEditAt;
        const sinceLastSave = now - this.lastSaveAt;
        const idle = inactivity >= IDLE_SAVE_INTERVAL && sinceLastSave >= IDLE_SAVE_INTERVAL;
        if (idle || sinceLastSave >= AUTO_SAVE_INTERVAL) {
            void this.save({autosave: true, dontSaveIfUnmodified: true});
        }
    }

    async save({
        autosave = false,
        exitSave = false,
        dontSaveIfUnmodified = false,
        extendedData,
    }: {
        autosave?: boolean;
        exitSave?: boolean;
        dontSaveIfUnmodified?: boolean;
        extendedData?: string;
    } = {}) {
        if (!this.writable) {
            this.post('Action_Save_Resp', {
                success: false,
                result: 'readonly',
                errorMsg: 'Document is read-only',
            });
            return false;
        }
        if (dontSaveIfUnmodified && !this.modified) {
            this.post('Action_Save_Resp', {success: true, result: 'unmodified'});
            return true;
        }
        this.hooks.setStatus('saving...');
        this.saving = true;
        this.lastSaveAt = Date.now();
        let r;
        try {
            r = await this.op('save', {
                ...this.hooks.getContent(),
                autosave,
                exitSave,
                modifiedByUser: this.modified,
                ...(extendedData && {extendedData}),
            });
        } catch (e) {
            r = {ok: false, reason: String(e)};
        }
        this.saving = false;
        this.lastSaveAt = Date.now();
        if (!r.ok && r.kind === 'tokenexpired') {
            // Server got a 401 on save. Ask the host for a fresh token; Reset_Access_Token retries the save.
            this.hooks.setStatus('waiting for a new access token');
            this.post('App_TokenExpired', {});
            clearTimeout(this.refreshTimeout);
            this.refreshTimeout = setTimeout(() => void this.save({autosave}), REFRESH_TIMEOUT + 1000);
            return false;
        }
        if (!r.ok) {
            this.hooks.setStatus(`save failed: ${r.status || ''} ${r.reason ?? ''}`);
            this.post('Action_Save_Resp', {
                success: false,
                result: r.reason ?? 'error',
                errorMsg: r.reason ?? '',
            });
            return false;
        }
        this.setModified(false);
        this.hooks.setStatus('saved');
        this.post('Action_Save_Resp', {success: true});
        return true;
    }

    uiSave(source: string) {
        if (!this.writable || this.store.info.hideSaveOption) return;
        this.post('UI_Save', {source});
        if (!this.disabledDefaults.UI_Save) void this.save();
    }

    /** Close: UI_Close (+ the deprecated 'close') first, the host decides; unless it disabled the default we end ourselves as well. */
    uiClose() {
        this.post('close', {EverModified: this.everModified, Deprecated: true});
        this.post('UI_Close', {EverModified: this.everModified});
        if (!this.disabledDefaults.UI_Close) void this.teardown();
    }

    async teardown() {
        if (this.closed) return;
        this.closed = true;
        this.clearTimers();
        if (this.writable && this.modified) await this.save({exitSave: true});
        await this.op('close', {}).catch(() => {});
        this.hooks.ended();
        this.post('Session_Closed', {});
    }

    /** Leaving the page without Close: exit-save + unlock, atomically, via beacon. */
    leave() {
        if (this.closed || !this.writable) return;
        this.closed = true;
        if (this.modified) {
            this.beacon('save', {
                ...this.hooks.getContent(),
                exitSave: true,
                modifiedByUser: true,
                unlockAfter: true,
            });
        } else this.beacon('close', {});
    }

    // ---- token expiry (Socket.ts) ----
    /** Warns the host when 15 minutes remain before access_token_ttl, and again every 2 minutes. */
    resetTokenExpiryTimer() {
        clearTimeout(this.expiryTimeout); // Always clear the old timer.
        this.expiryWarningCount = 0;
        const ttl = parseInt(this.accessTokenTtl, 10);
        if (this.store.token && ttl) {
            const tokenExpiryWarning = 900 * 1000; // Warn when 15 minutes remain
            const delayMs = ttl - Date.now() - tokenExpiryWarning;
            if (delayMs > 0) {
                this.expiryTimeout = setTimeout(() => this.sessionExpiredWarning(), delayMs);
            } else {
                // Token is already inside the 15-minute warning window (or has expired). Fire immediately.
                this.sessionExpiredWarning();
                // Retrigger every 2 minutes, as a reminder (in place of the repeat that sessionExpiredWarning armed).
                clearTimeout(this.expiryTimeout);
                this.expiryTimeout = setTimeout(() => this.resetTokenExpiryTimer(), 2 * 60 * 1000);
            }
        }
    }

    sessionExpiredWarning() {
        clearTimeout(this.expiryTimeout);
        const ttl = parseInt(this.accessTokenTtl, 10);
        const remainingMs = ttl - Date.now();
        this.hooks.setStatus(
            remainingMs <= 0 ? 'session expired' : `session expires at ${new Date(ttl).toLocaleString()}`,
        );

        // Notify the host so it can refresh the token programmatically.
        this.post('App_TokenExpiring', {Timeout: Math.max(remainingMs, 0)});

        // If the user still doesn't refresh the session, warn again periodically. Cap at 10 retries (~20 minutes, i.e.
        // ~5 minutes after the access_token expires) so we don't spam the host indefinitely.
        this.expiryWarningCount++;
        if (this.expiryWarningCount < 10) {
            this.expiryTimeout = setTimeout(() => this.sessionExpiredWarning(), 120 * 1000);
        }
    }

    /** Reset_Access_Token: the new token goes to the server (resetaccesstoken), and an upload that waited for it is retried. */
    resetAccessToken(values: {token?: string; ttl?: string}) {
        // No ttl implies no expiry tracking, matching the legacy single-arg form of the resetaccesstoken command.
        const ttl = values.ttl ? String(values.ttl) : '0';
        void this.op('token', {token: values.token, ttl}).then((r) => r.retry && this.save());
        this.accessTokenTtl = ttl;
        clearTimeout(this.refreshTimeout);
        this.resetTokenExpiryTimer();
    }

    // ---- Save As: Action_SaveAs {Filename, Notify} ----
    async saveAs(filename: string, notify: boolean) {
        if (this.store.info.userCanNotWriteRelative) {
            this.notifySave = Boolean(notify);
            return this.post('Action_Save_Resp', {
                success: false,
                result: 'unsupported',
                errorMsg: 'The host does not allow Save As',
            });
        }
        this.notifySave = Boolean(notify);
        this.hooks.setStatus('creating copy...');
        let r;
        try {
            r = await this.op('saveas', {filename, ...this.hooks.getContent()});
        } catch (e) {
            r = {ok: false, reason: String(e)};
        }
        if (!r.ok) {
            this.hooks.setStatus(`save as failed: ${r.reason ?? r.status}`);
            return this.post('Action_Save_Resp', {
                success: false,
                result: r.reason ?? 'error',
                errorMsg: r.reason ?? '',
            });
        }
        this.hooks.setStatus('saved a copy');
        // The host resolves fileName against the folder of the current file, so keep the sub-path the host asked for
        // and use the name the host chose.
        const dir = filename.includes('/') ? filename.slice(0, filename.lastIndexOf('/') + 1) : '';
        this.post('Action_Save_Resp', {
            success: true,
            fileName: encodeURIComponent(dir + r.Name).replaceAll('%2F', '/'),
        });
    }

    // ---- host -> client messages ----
    private async onMessage(e: MessageEvent) {
        if (!this.originAllowed(e)) return;
        let msg = e.data;
        if (typeof msg === 'string') {
            try {
                msg = JSON.parse(msg);
            } catch {
                return;
            }
        }
        if (!msg || typeof msg !== 'object' || !('MessageId' in msg)) return;
        await handleHostMessage(this, msg);
    }
}
