// The WOPI client, as Collabora Online is seen by the OpenCloud web host (opencloud-web: packages/web-app-external).
// The contract, taken from the Collabora Online sources (browser/src/map/handler/Map.WOPI.js,
// wsd/FileServer.cpp, wsd/wopi/WopiStorage.cpp):
//
//  * Launch: the host POSTs access_token, access_token_ttl, ui_defaults and css_variables (the middleware in
//    metro.config.js takes them, makes the host calls and keeps the result as a session); we theme from the
//    last two and track the ttl.
//  * Host API: JSON {MessageId, SendTime, Values} over window.postMessage, sent to the parent only at
//    PostMessageOrigin, accepted only from the parent window at an allowed origin.
//  * Handshake: App_LoadingStatus Frame_Ready -> host answers Host_PostmessageReady -> we send
//    App_LoadingStatus Document_Loaded. Everything but UI tweaks / Close_Session / Get_User_State is
//    ignored until the host said ready.
//  * Storage: LOCK on load (read-only if refused), REFRESH_LOCK every 15 min, PUT with
//    IsAutosave/IsExitSave/IsModifiedByUser, PUT_RELATIVE for Save As, UNLOCK on close. All proxied via
//    /wopi/* on the middleware.

export type Store = {
  appName: string;
  encoding: 'base64';
  lang: string;
  fileName: string;
  breadcrumbName: string;
  writable: boolean;
  lock: string;
  lockFailure: string;
  lastModified: string;
  /** The file, base64. */
  content: string;
  src: string;
  token: string;
  tokenTtl: number;
  uiDefaults: string;
  cssVariables: string;
  postMessageOrigin: string;
  info: {
    userCanNotWriteRelative: boolean;
    supportsUpdate: boolean;
    supportsRename: boolean;
    userCanRename: boolean;
    hideSaveOption: boolean;
    hidePrintOption: boolean;
    hideExportOption: boolean;
    disableCopy: boolean;
    userFriendlyName: string;
    userId: string;
    isAnonymousUser: boolean;
  };
};

/** The launch's session: the file and the token the host handed over. Without one there is nothing to open. */
export async function fetchStore(): Promise<Store | { error: string }> {
  const id = new URLSearchParams(location.search).get('s');
  if (!id) return { error: 'Not authorized: no access token. Open this file from the host app.' };
  const res = await fetch(`/session/${encodeURIComponent(id)}`);
  if (!res.ok) return { error: 'Not authorized: this launch is not known to the app.' };
  return res.json();
}

/** What the app on top of the session supplies. */
export type Hooks = {
  /** The file as it is now. */
  getContent(): { content: string; encoding: 'utf8' | 'base64' };
  setStatus(text: string): void;
  /** The session turned read-only (the lock was lost). */
  readOnly(): void;
  /** The session ended; the app has nothing left to show. */
  ended(): void;
  focus?(): void;
  insertText?(text: string): void;
  selectedText?(): string;
};

const kv = (str: string) =>
  Object.fromEntries(
    (str || '')
      .split(';')
      .filter(Boolean)
      .map((p) => {
        const i = p.indexOf('=');
        return [p.slice(0, i).trim(), p.slice(i + 1).trim()];
      }),
  );

/** ui_defaults "UITheme=dark;..." / css_variables "--x=y;...": the host's theme, host values winning. */
export function theme(store: Store) {
  const dark = (kv(store.uiDefaults).UITheme ?? 'dark') !== 'light';
  const vars: Record<string, string> = dark
    ? { '--bg': '#222', '--fg': '#eee', '--bar': '#333', '--canvas': '#1b1b1b', '--primary': '#4f8cff', '--border': '#444', '--radius': '4px' }
    : { '--bg': '#f5f5f5', '--fg': '#222', '--bar': '#fff', '--canvas': '#fff', '--primary': '#1a5fd0', '--border': '#ccc', '--radius': '4px' };
  Object.assign(vars, kv(store.cssVariables));
  return { dark, vars };
}

const bytesToBase64 = (text: string) => {
  const bytes = new TextEncoder().encode(text);
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin);
};

export const decodeText = (base64: string) => new TextDecoder().decode(Uint8Array.from(atob(base64), (c) => c.charCodeAt(0)));

export class Wopi {
  writable: boolean;
  modified = false;
  private everModified = false;
  private closed = false;
  private token: string;
  private tokenTtl: number;
  private timestamp: string;
  private notifySave = false; // Action_Save_Resp is only sent when the host asked (Notify)
  private hostReady = false;
  private appLoaded = false;
  private disabledDefaults: Record<string, boolean> = {};
  private timers: ReturnType<typeof setTimeout>[] = [];
  private idleSave?: ReturnType<typeof setTimeout>;
  private tokenTimer?: ReturnType<typeof setTimeout>;
  private tokenWarnings = 0;
  private loadedAt = Date.now();
  private lastActivity = Date.now();
  private parentOrigin = '';

  constructor(
    readonly store: Store,
    private hooks: Hooks,
  ) {
    this.writable = store.writable;
    this.token = store.token;
    this.tokenTtl = store.tokenTtl;
    this.timestamp = store.lastModified;
    try {
      this.parentOrigin = location.ancestorOrigins?.[0] ?? '';
    } catch {}
    if (!this.parentOrigin) {
      try {
        this.parentOrigin = new URL(document.referrer).origin;
      } catch {}
    }
  }

  get status() {
    return this.writable ? 'editing' : this.store.lockFailure ? `read only (${this.store.lockFailure})` : 'read only';
  }

  // ---- lifecycle ----
  /** Listens to the host, keeps the lock and the token alive, and says the frame is ready. */
  start() {
    const onMessage = (e: MessageEvent) => void this.onMessage(e);
    const onActivity = () => (this.lastActivity = Date.now());
    const onHide = () => this.leave();
    window.addEventListener('message', onMessage);
    window.addEventListener('pagehide', onHide);
    for (const ev of ['keydown', 'pointerdown', 'pointermove']) window.addEventListener(ev, onActivity, { passive: true });

    if (this.writable && this.store.lock) {
      // wsd refreshes the lock every storage.wopi.locking.refresh (900 s)
      this.timers.push(
        setInterval(async () => {
          const r = await this.op('refresh', {}).catch(() => ({ ok: false }));
          if (!r.ok) {
            this.writable = false;
            this.hooks.readOnly();
            this.hooks.setStatus('read only (lost lock)');
          }
        }, 900_000) as never,
      );
    }
    this.scheduleTokenTimer();
    // Frame_Ready: the host answers with Host_PostmessageReady.
    this.post('App_LoadingStatus', { Status: 'Frame_Ready', Features: { VersionStates: true } });

    return () => {
      window.removeEventListener('message', onMessage);
      window.removeEventListener('pagehide', onHide);
      for (const ev of ['keydown', 'pointerdown', 'pointermove']) window.removeEventListener(ev, onActivity);
      this.clearTimers();
    };
  }

  private clearTimers() {
    for (const t of this.timers.splice(0)) clearTimeout(t);
    clearTimeout(this.idleSave);
    clearTimeout(this.tokenTimer);
  }

  // ---- postMessage ----
  post(id: string, values: Record<string, unknown> = {}) {
    if (window.parent === window.self) return;
    if (id === 'Action_Save_Resp') {
      if (!this.notifySave) return; // Collabora filters unrequested save responses
      this.notifySave = false;
    }
    window.parent.postMessage(JSON.stringify({ MessageId: id, SendTime: Date.now(), Values: values }), this.store.postMessageOrigin);
  }

  private originAllowed(e: MessageEvent) {
    if (e.origin === 'null') return false;
    if (e.source !== window.parent) return false;
    if (this.store.postMessageOrigin !== '*') return e.origin === this.store.postMessageOrigin;
    return !this.parentOrigin || e.origin === this.parentOrigin;
  }

  // ---- WOPI proxy ----
  private async op(name: string, body: Record<string, unknown>) {
    const res = await fetch(`/wopi/${name}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ src: this.store.src, token: this.token, lock: this.store.lock, ...body }),
    });
    return res.json();
  }

  private beacon(name: string, body: Record<string, unknown>) {
    navigator.sendBeacon(
      `/wopi/${name}`,
      new Blob([JSON.stringify({ src: this.store.src, token: this.token, lock: this.store.lock, ...body })], { type: 'application/json' }),
    );
  }

  // ---- state ----
  setModified(m: boolean) {
    if (m === this.modified) return;
    this.modified = m;
    this.everModified = this.everModified || m;
    this.hooks.setStatus(m ? 'modified' : 'saved');
    this.post('Doc_ModifiedStatus', { Modified: m });
  }

  /** The app changed the file: modified now, saved by itself after 30 s without another change (wsd's idlesave). */
  edited() {
    if (!this.writable) return;
    this.setModified(true);
    clearTimeout(this.idleSave);
    this.idleSave = setTimeout(() => this.modified && void this.save({ autosave: true }), 30_000);
  }

  async save({ autosave = false, exitSave = false, dontSaveIfUnmodified = false, extendedData }: { autosave?: boolean; exitSave?: boolean; dontSaveIfUnmodified?: boolean; extendedData?: string } = {}) {
    if (!this.writable) {
      this.post('Action_Save_Resp', { success: false, result: 'readonly', errorMsg: 'Document is read-only' });
      return false;
    }
    if (dontSaveIfUnmodified && !this.modified) {
      this.post('Action_Save_Resp', { success: true, result: 'unmodified' });
      return true;
    }
    this.hooks.setStatus('saving...');
    let r;
    try {
      r = await this.op('save', { ...this.hooks.getContent(), timestamp: this.timestamp, autosave, exitSave, modifiedByUser: this.modified, ...(extendedData && { extendedData }) });
    } catch (e) {
      r = { ok: false, reason: String(e) };
    }
    if (!r.ok) {
      this.hooks.setStatus(`save failed: ${r.status ?? ''} ${r.reason ?? ''}`);
      if (r.status === 401 || r.status === 403) this.post('App_TokenExpired', {});
      this.post('Action_Save_Resp', { success: false, result: r.reason ?? 'error', errorMsg: r.reason ?? '' });
      return false;
    }
    if (r.lastModified) this.timestamp = r.lastModified;
    this.setModified(false);
    this.hooks.setStatus('saved');
    this.post('Action_Save_Resp', { success: true });
    return true;
  }

  uiSave(source: string) {
    if (!this.writable || this.store.info.hideSaveOption) return;
    this.post('UI_Save', { source });
    if (!this.disabledDefaults.UI_Save) void this.save();
  }

  /** Close: UI_Close (+ the deprecated 'close') first, the host decides; unless it disabled the default we end ourselves as well. */
  uiClose() {
    this.post('close', { EverModified: this.everModified, Deprecated: true });
    this.post('UI_Close', { EverModified: this.everModified });
    if (!this.disabledDefaults.UI_Close) void this.teardown();
  }

  async teardown() {
    if (this.closed) return;
    this.closed = true;
    this.clearTimers();
    if (this.writable && this.store.lock) {
      if (this.modified) await this.save({ exitSave: true });
      await this.op('unlock', {}).catch(() => {});
    } else if (this.writable && this.modified) {
      await this.save({ exitSave: true });
    }
    this.hooks.ended();
    this.post('Session_Closed', {});
  }

  /** Leaving the page without Close: exit-save + unlock, atomically, via beacon. */
  private leave() {
    if (this.closed || !this.writable) return;
    this.closed = true;
    if (this.modified) this.beacon('save', { ...this.hooks.getContent(), timestamp: this.timestamp, exitSave: true, modifiedByUser: true, unlockAfter: true });
    else if (this.store.lock) this.beacon('unlock', {});
  }

  // ---- token expiry ----
  private scheduleTokenTimer() {
    this.tokenWarnings = 0;
    clearTimeout(this.tokenTimer);
    if (!this.tokenTtl) return;
    const delay = this.tokenTtl - Date.now() - 900_000; // warn when 15 minutes remain
    this.tokenTimer = setTimeout(() => this.tokenWarn(), Math.max(delay, 0));
  }

  private tokenWarn() {
    this.post('App_TokenExpiring', { Timeout: Math.max(this.tokenTtl - Date.now(), 0) });
    if (++this.tokenWarnings < 10) this.tokenTimer = setTimeout(() => this.tokenWarn(), 120_000);
  }

  // ---- Save As: Action_SaveAs {Filename, Notify} ----
  private async saveAs(filename: string, notify: boolean) {
    if (this.store.info.userCanNotWriteRelative) {
      this.notifySave = Boolean(notify);
      return this.post('Action_Save_Resp', { success: false, result: 'unsupported', errorMsg: 'The host does not allow Save As' });
    }
    this.notifySave = Boolean(notify);
    this.hooks.setStatus('creating copy...');
    let r;
    try {
      r = await this.op('saveas', { filename, ...this.hooks.getContent() });
    } catch (e) {
      r = { ok: false, reason: String(e) };
    }
    if (!r.ok) {
      this.hooks.setStatus(`save as failed: ${r.reason ?? r.status}`);
      return this.post('Action_Save_Resp', { success: false, result: r.reason ?? 'error', errorMsg: r.reason ?? '' });
    }
    this.hooks.setStatus('saved a copy');
    // The host resolves fileName against the folder of the current file, so keep the sub-path the host asked for
    // and use the name the host chose.
    const dir = filename.includes('/') ? filename.slice(0, filename.lastIndexOf('/') + 1) : '';
    this.post('Action_Save_Resp', { success: true, fileName: encodeURIComponent(dir + r.Name).replaceAll('%2F', '/') });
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
    const v = msg.Values ?? {};

    // allowed before the handshake completes
    switch (msg.MessageId) {
      case 'Close_Session':
        return this.teardown();
      case 'Get_User_State': {
        const idle = Date.now() - this.lastActivity > 5 * 60_000;
        return this.post('Get_User_State_Resp', { State: idle ? 'idle' : 'active', Elapsed: Date.now() - this.lastActivity });
      }
      case 'Host_PostmessageReady': {
        if (this.hostReady) return;
        this.hostReady = true;
        this.appLoaded = true;
        const { fileName, appName } = this.store;
        document.title = `${fileName} - ${appName}`;
        this.post('Doc_Title', { Title: `${fileName} - ${appName}`, DocName: fileName, DocType: 'text', ProductName: appName });
        return this.post('App_LoadingStatus', { Status: 'Document_Loaded', DocumentLoadedTime: Date.now() - this.loadedAt });
      }
      case 'Show_Button': case 'Hide_Button': case 'Remove_Button':
      case 'Error_Messages': case 'Show_Menubar': case 'Hide_Menubar': case 'Show_Ruler': case 'Hide_Ruler':
      case 'Show_StatusBar': case 'Hide_StatusBar': case 'Show_Command': case 'Hide_Command':
      case 'Show_Menu_Item': case 'Hide_Menu_Item': case 'Show_Sidebar': case 'Hide_Sidebar':
      case 'Collapse_Notebookbar': case 'Extend_Notebookbar': case 'Show_NotebookTab': case 'Hide_NotebookTab':
      case 'Remove_Statusbar_Element': case 'Insert_Button': case 'Insert_ContextualButton':
      case 'Hint_OnscreenKeyboard': case 'Hint_NoOnscreenKeyboard':
        return; // chrome this client doesn't have
    }
    if (!this.hostReady) return console.error('PostMessage ignored: not ready.');
    if (msg.MessageId === 'Grab_Focus') return this.hooks.focus?.();
    if (!this.appLoaded) return console.error(`Document not loaded yet; ignoring '${msg.MessageId}'.`);

    const info = this.store.info;
    switch (msg.MessageId) {
      case 'Set_Settings': break; // AlwaysActive: nothing to keep alive here
      case 'Disable_Default_UIAction':
        if (v.action && v.disable !== undefined) this.disabledDefaults[v.action] = v.disable;
        break;
      case 'Get_Views':
        this.post('Get_Views_Resp', [{ ViewId: 0, UserName: info.userFriendlyName, UserId: info.userId, UserExtraInfo: {}, Color: 0, ReadOnly: !this.writable, IsCurrentView: true }]);
        break;
      case 'Reset_Access_Token':
        if (v.token) {
          this.token = v.token;
          this.tokenTtl = Number(v.ttl) || 0;
          this.scheduleTokenTimer();
        }
        break;
      case 'Action_Save':
        this.notifySave = Boolean(v.Notify);
        await this.save({ dontSaveIfUnmodified: Boolean(v.DontSaveIfUnmodified), extendedData: v.ExtendedData && encodeURIComponent(v.ExtendedData) });
        break;
      case 'Action_Close': void this.teardown(); break;
      case 'Action_Fullscreen':
        if (document.fullscreenElement) void document.exitFullscreen();
        else void document.documentElement.requestFullscreen?.();
        break;
      case 'Action_Print': if (!info.hidePrintOption) window.print(); break;
      case 'Action_Export': this.post('Action_Save_Resp', { success: false, result: 'unsupported' }); break;
      case 'Action_InsertGraphic': case 'Action_InsertMultimedia':
        if (v.url) this.hooks.insertText?.(v.url);
        break;
      case 'Action_InsertLink':
        if (v.url) this.hooks.insertText?.(v.text && v.text !== v.url ? `${v.text} (${v.url})` : v.url);
        break;
      case 'Action_Paste':
        if (v.Mimetype && v.Data) this.hooks.insertText?.(String(v.Data));
        break;
      case 'Action_Copy':
        this.post('Action_Copy_Resp', { Mimetype: v.Mimetype ?? 'text/plain', Data: this.hooks.selectedText?.() ?? '' });
        break;
      case 'Action_ShowBusy': this.hooks.setStatus(v.Label ?? 'busy...'); break;
      case 'Action_HideBusy': this.hooks.setStatus(this.modified ? 'modified' : this.status); break;
      case 'Get_Export_Formats': this.post('Get_Export_Formats_Resp', []); break;
      case 'Get_Comments': this.post('Get_Comments_Resp', { Comments: [] }); break;
      case 'Action_SaveAs': if (v.Filename != null) await this.saveAs(v.Filename, v.Notify); break;
      case 'Action_ChangeUIMode': this.post('Action_ChangeUIMode_Resp', { Mode: v.Mode }); break;
      case 'Send_UNO_Command': break; // no UNO here
    }
  }

  /** The text of `value` as the file's bytes, for an app whose file is text. */
  static text(value: string) {
    return { content: bytesToBase64(value), encoding: 'base64' as const };
  }
}
