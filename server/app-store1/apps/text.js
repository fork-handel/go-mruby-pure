// StoreOne's editor view, bundled by Metro (served at /editor.bundle).
//
// This is a WOPI *client* that behaves like Collabora Online as the OpenCloud
// web host sees it (opencloud-web: packages/web-app-external). The contract,
// taken from the Collabora Online sources (browser/src/map/handler/Map.WOPI.js,
// wsd/FileServer.cpp, wsd/wopi/WopiStorage.cpp):
//
//  * Launch: the host POSTs access_token, access_token_ttl, ui_defaults and
//    css_variables (server side, see metro.config.js); we theme from the last
//    two and track the ttl.
//  * Host API: JSON {MessageId, SendTime, Values} over window.postMessage,
//    sent to the parent only at PostMessageOrigin, accepted only from the
//    parent window at an allowed origin.
//  * Handshake: App_LoadingStatus Frame_Ready -> host answers
//    Host_PostmessageReady -> we send App_LoadingStatus Document_Loaded.
//    Everything but UI tweaks / Close_Session / Get_User_State is ignored
//    until the host said ready.
//  * Storage: LOCK on load (read-only if refused), REFRESH_LOCK every 15 min,
//    PUT with IsAutosave/IsExitSave/IsModifiedByUser, PUT_RELATIVE for Save As,
//    UNLOCK on close. All proxied via /wopi/* on the Metro server.
// The declaration the host reads: the endpoint (`/<id>`), the discovery entry and the claims are this.
exports.app = { id: "text", name: "StoreText", extensions: ["txt", "csv"], priority: true };
// The server only reads the declaration above; the rest is the app, which runs in the browser.
if (typeof window !== "undefined") {
  const store = window.__STORE__;
  const info = store.info;

  // ---- theming (ui_defaults "UITheme=dark;..." / css_variables "--x=y;...") ----
  const kv = (str) =>
    Object.fromEntries(
      (str || "").split(";").filter(Boolean).map((p) => {
        const i = p.indexOf("=");
        return [p.slice(0, i).trim(), p.slice(i + 1).trim()];
      }),
    );
  const uiDefaults = kv(store.uiDefaults);
  const dark = (uiDefaults.UITheme ?? "dark") !== "light";
  const rootVars = dark
    ? { "--co-body-bg": "#222", "--co-color-main-text": "#eee", "--co-color-background-light": "#333",
        "--color-background-dark": "#1b1b1b", "--color-canvas": "#1b1b1b", "--color-main-text": "#eee",
        "--co-primary-element": "#4f8cff", "--color-border": "#444", "--co-border-radius": "4px" }
    : { "--co-body-bg": "#f5f5f5", "--co-color-main-text": "#222", "--co-color-background-light": "#fff",
        "--color-background-dark": "#e8e8e8", "--color-canvas": "#fff", "--color-main-text": "#222",
        "--co-primary-element": "#1a5fd0", "--color-border": "#ccc", "--co-border-radius": "4px" };
  Object.assign(rootVars, kv(store.cssVariables)); // host values win
  for (const [k, v] of Object.entries(rootVars)) document.documentElement.style.setProperty(k, v);
  document.documentElement.style.colorScheme = dark ? "dark" : "light";

  const style = document.createElement("style");
  style.textContent = `
  html,body{height:100%;margin:0;font:14px system-ui,sans-serif;background:var(--co-body-bg);color:var(--co-color-main-text)}
  body{display:flex;flex-direction:column}
  header{display:flex;gap:8px;align-items:center;padding:6px 12px;background:var(--co-color-background-light);border-bottom:1px solid var(--color-border)}
  header b{flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#status{opacity:.7;margin-right:8px}
  textarea{flex:1;border:0;padding:12px;background:var(--color-canvas);color:var(--color-main-text);font:13px ui-monospace,monospace;resize:none;outline:0}
  button{padding:4px 12px;border-radius:var(--co-border-radius);border:1px solid var(--color-border);background:var(--color-background-dark);color:inherit;cursor:pointer}
  button.primary{background:var(--co-primary-element);border-color:transparent;color:#fff}
  button[hidden]{display:none}button:disabled{opacity:.5;cursor:default}
  #mentions{position:fixed;background:var(--co-color-background-light);border:1px solid var(--color-border);border-radius:var(--co-border-radius);min-width:180px;z-index:9}
  #mentions div{padding:4px 10px;cursor:pointer}#mentions div:hover{background:var(--color-background-dark)}
  #closed{margin:auto;opacity:.7}`;
  document.head.appendChild(style);

  // ---- state ----
  let writable = store.writable;
  let modified = false;
  let everModified = false;
  let closed = false;
  let token = store.token;
  let tokenTtl = store.tokenTtl;
  let timestamp = store.lastModified; // X-LOOL-WOPI-Timestamp conflict detection
  let notifySave = false; // Action_Save_Resp is only sent when the host asked (Notify)
  let hostReady = false;
  let appLoaded = false;
  const disabledDefaults = {}; // Disable_Default_UIAction
  const hiddenButtons = new Set();
  const loadedAt = Date.now();

  // ---- DOM ----
  const header = document.createElement("header");
  const title = document.createElement("b");
  title.textContent = store.breadcrumbName || store.fileName;
  const status = document.createElement("span");
  status.id = "status";
  const setStatus = (t) => { status.textContent = t; };
  setStatus(writable ? "editing" : store.lockFailure ? `read only (${store.lockFailure})` : "read only");

  const buttons = {};
  function addButton(id, label, onClick, cls = "") {
    const b = document.createElement("button");
    b.id = id;
    b.textContent = label;
    b.className = cls;
    b.addEventListener("click", onClick);
    buttons[id] = b;
    return b;
  }
  const textarea = document.createElement("textarea");
  textarea.value = store.content;
  textarea.readOnly = !writable;
  if (info.disableCopy) {
    for (const ev of ["copy", "cut"]) textarea.addEventListener(ev, (e) => e.preventDefault());
  }

  header.append(title, status);
  if (writable) {
    if (!info.hideSaveOption) header.append(addButton("save", "Save", () => uiSave("toolbar"), "primary"));
    if (!info.userCanNotWriteRelative) header.append(addButton("saveas", "Save as…", () => post("UI_SaveAs", { format: undefined })));
    header.append(
      addButton("insertgraphic", "Image", () => post("UI_InsertGraphic")),
      addButton("insertfile", "File", () => post("UI_InsertFile", { callback: "Action_InsertMultimedia", mimeTypeFilter: [] })),
      addButton("pick-link", "Link", () => post("UI_PickLink")),
    );
  }
  header.append(addButton("close", "Close", () => uiClose()));
  document.body.append(header, textarea);

  // ---- postMessage ----
  const parentOrigin = (() => {
    try { if (location.ancestorOrigins?.[0]) return location.ancestorOrigins[0]; } catch {}
    try { return new URL(document.referrer).origin; } catch {}
    return "";
  })();

  function post(id, values = {}) {
    if (window.parent === window.self) return;
    if (id === "Action_Save_Resp") {
      if (!notifySave) return; // Collabora filters unrequested save responses
      notifySave = false;
    }
    window.parent.postMessage(
      JSON.stringify({ MessageId: id, SendTime: Date.now(), Values: values }),
      store.postMessageOrigin,
    );
  }

  function originAllowed(e) {
    if (e.origin === "null") return false;
    if (e.source !== window.parent) return false;
    if (store.postMessageOrigin !== "*") return e.origin === store.postMessageOrigin;
    return !parentOrigin || e.origin === parentOrigin;
  }

  // ---- WOPI proxy ----
  async function op(name, body) {
    const res = await fetch(`/wopi/${name}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ src: store.src, token, lock: store.lock, ...body }),
    });
    return res.json();
  }

  function beacon(name, body) {
    navigator.sendBeacon(`/wopi/${name}`, new Blob(
      [JSON.stringify({ src: store.src, token, lock: store.lock, ...body })],
      { type: "application/json" },
    ));
  }

  function setModified(m) {
    if (m === modified) return;
    modified = m;
    everModified = everModified || m;
    setStatus(m ? "modified" : "saved");
    post("Doc_ModifiedStatus", { Modified: m });
  }

  async function save({ autosave = false, exitSave = false, dontSaveIfUnmodified = false, extendedData } = {}) {
    if (!writable) {
      post("Action_Save_Resp", { success: false, result: "readonly", errorMsg: "Document is read-only" });
      return false;
    }
    if (dontSaveIfUnmodified && !modified) {
      post("Action_Save_Resp", { success: true, result: "unmodified" });
      return true;
    }
    setStatus("saving...");
    let r;
    try {
      r = await op("save", {
        content: textarea.value, timestamp, autosave, exitSave, modifiedByUser: modified,
        ...(extendedData && { extendedData }),
      });
    } catch (e) {
      r = { ok: false, reason: String(e) };
    }
    if (!r.ok) {
      setStatus(`save failed: ${r.status ?? ""} ${r.reason ?? ""}`);
      if (r.status === 401 || r.status === 403) post("App_TokenExpired", {});
      post("Action_Save_Resp", { success: false, result: r.reason ?? "error", errorMsg: r.reason ?? "" });
      return false;
    }
    if (r.lastModified) timestamp = r.lastModified;
    setModified(false);
    setStatus("saved");
    post("Action_Save_Resp", { success: true });
    return true;
  }

  function uiSave(source) {
    if (!writable || info.hideSaveOption) return;
    post("UI_Save", { source });
    if (!disabledDefaults.UI_Save) save();
  }

  // Close: UI_Close (+ the deprecated 'close') first, the host decides; unless
  // the host disabled the default action we tear down ourselves as well.
  function uiClose() {
    post("close", { EverModified: everModified, Deprecated: true });
    post("UI_Close", { EverModified: everModified });
    if (!disabledDefaults.UI_Close) teardown();
  }

  async function teardown() {
    if (closed) return;
    closed = true;
    clearTimers();
    if (writable && store.lock) {
      if (modified) await save({ exitSave: true });
      await op("unlock", {}).catch(() => {});
    } else if (writable && modified) {
      await save({ exitSave: true });
    }
    textarea.remove();
    header.remove();
    const gone = document.createElement("div");
    gone.id = "closed";
    gone.textContent = "Document closed";
    document.body.append(gone);
    post("Session_Closed", {});
  }

  // leaving the page without Close: exit-save + unlock, atomically, via beacon
  window.addEventListener("pagehide", () => {
    if (closed || !writable) return;
    closed = true;
    if (modified) beacon("save", { content: textarea.value, timestamp, exitSave: true, modifiedByUser: true, unlockAfter: true });
    else if (store.lock) beacon("unlock", {});
  });

  // ---- editing, autosave, lock refresh, token expiry ----
  const timers = [];
  const clearTimers = () => timers.splice(0).forEach(clearTimeout);
  let idleTimer;
  textarea.addEventListener("input", () => {
    if (!writable) return;
    setModified(true);
    clearTimeout(idleTimer);
    idleTimer = setTimeout(() => modified && save({ autosave: true }), 30_000); // wsd idlesave default
    maybeMention();
  });

  if (writable && store.lock) {
    // wsd refreshes the lock every storage.wopi.locking.refresh (900 s)
    const refresh = setInterval(async () => {
      const r = await op("refresh", {}).catch(() => ({ ok: false }));
      if (!r.ok) {
        writable = false;
        textarea.readOnly = true;
        setStatus("read only (lost lock)");
      }
    }, 900_000);
    timers.push(refresh);
  }

  let tokenWarnings = 0;
  function scheduleTokenTimer() {
    tokenWarnings = 0;
    clearTimeout(tokenTimer);
    if (!tokenTtl) return;
    const delay = tokenTtl - Date.now() - 900_000; // warn when 15 minutes remain
    tokenTimer = setTimeout(tokenWarn, Math.max(delay, 0));
  }
  let tokenTimer;
  function tokenWarn() {
    post("App_TokenExpiring", { Timeout: Math.max(tokenTtl - Date.now(), 0) });
    if (++tokenWarnings < 10) tokenTimer = setTimeout(tokenWarn, 120_000);
  }
  scheduleTokenTimer();

  // ---- text insertion (Action_Insert*) ----
  function insertText(text) {
    if (!writable) return;
    const { selectionStart: s, selectionEnd: e } = textarea;
    textarea.setRangeText(text, s, e, "end");
    textarea.dispatchEvent(new Event("input"));
    textarea.focus();
  }

  // ---- @mentions: UI_Mention autocomplete -> Action_Mention list ----
  const mentions = document.createElement("div");
  mentions.id = "mentions";
  mentions.hidden = true;
  document.body.append(mentions);
  let mentionDebounce;
  function maybeMention() {
    clearTimeout(mentionDebounce);
    const before = textarea.value.slice(0, textarea.selectionStart);
    const m = /(?:^|\s)@([^\s@]*)$/.exec(before);
    if (!m || m[1] === "") { mentions.hidden = true; return; }
    mentionDebounce = setTimeout(() => post("UI_Mention", { type: "autocomplete", text: m[1] }), 300);
  }
  function showMentions(list) {
    mentions.replaceChildren();
    if (!list.length) { mentions.hidden = true; return; }
    for (const u of list) {
      const row = document.createElement("div");
      row.textContent = u.label ?? u.username;
      row.addEventListener("mousedown", (ev) => {
        ev.preventDefault();
        const pos = textarea.selectionStart;
        const start = textarea.value.slice(0, pos).lastIndexOf("@");
        textarea.setRangeText(`${u.label ?? u.username} (${u.profile}) `, start, pos, "end");
        textarea.dispatchEvent(new Event("input"));
        post("UI_Mention", { type: "selected", username: u.username, label: u.label });
        mentions.hidden = true;
      });
      mentions.append(row);
    }
    mentions.style.left = "24px";
    mentions.style.top = `${header.offsetHeight + 8}px`;
    mentions.hidden = false;
  }

  // ---- Save As: Action_SaveAs {Filename, Notify} ----
  async function saveAs(filename, notify) {
    notifySave = Boolean(notify);
    const parts = filename.split(".");
    if (parts.length < 2) {
      post("Action_Save_Resp", { success: false, result: "File name should contain an extension." });
      return;
    }
    const format = parts.pop();
    if (format === "pdf" || format === "epub") {
      // Exports need the conversion backend this client does not have.
      post("Action_Save_Resp", { success: false, result: "unsupported", errorMsg: `Export as ${format} is not supported` });
      return;
    }
    setStatus("creating copy...");
    let r;
    try {
      r = await op("saveas", { filename, content: textarea.value });
    } catch (e) {
      r = { ok: false, reason: String(e) };
    }
    if (!r.ok) {
      setStatus(`save as failed: ${r.reason ?? r.status}`);
      post("Action_Save_Resp", { success: false, result: r.reason ?? "error", errorMsg: r.reason ?? "" });
      return;
    }
    setStatus("saved a copy");
    // The host resolves fileName against the folder of the current file, so
    // keep the sub-path the host asked for and use the name the host chose.
    const dir = filename.includes("/") ? filename.slice(0, filename.lastIndexOf("/") + 1) : "";
    post("Action_Save_Resp", { success: true, fileName: encodeURIComponent(dir + r.Name).replaceAll("%2F", "/") });
  }

  // ---- host -> client messages ----
  const idleActivity = { last: Date.now() };
  for (const ev of ["keydown", "pointerdown", "pointermove"]) {
    window.addEventListener(ev, () => { idleActivity.last = Date.now(); }, { passive: true });
  }

  function applyButtonVisibility(id, show) {
    const b = buttons[id];
    if (show) hiddenButtons.delete(id); else hiddenButtons.add(id);
    if (b) b.hidden = !show;
  }

  window.addEventListener("message", async (e) => {
    if (!originAllowed(e)) return;
    let msg = e.data;
    if (typeof msg === "string") {
      try { msg = JSON.parse(msg); } catch { return; }
    }
    if (!msg || typeof msg !== "object" || !("MessageId" in msg)) return;
    const v = msg.Values ?? {};

    // allowed before the handshake completes
    switch (msg.MessageId) {
      case "Close_Session": return teardown();
      case "Show_Button": case "Hide_Button": case "Remove_Button":
        if (!v.id) return console.error('Property "Values.id" not set');
        return applyButtonVisibility(v.id, msg.MessageId === "Show_Button");
      case "Get_User_State": {
        const idle = Date.now() - idleActivity.last > 5 * 60_000;
        return post("Get_User_State_Resp", { State: idle ? "idle" : "active", Elapsed: Date.now() - idleActivity.last });
      }
      case "Host_PostmessageReady":
        if (hostReady) return;
        hostReady = true;
        appLoaded = true;
        post("Doc_Title", { Title: `${store.fileName} - ${store.appName}`, DocName: store.fileName, DocType: "text", ProductName: store.appName });
        document.title = `${store.fileName} - ${store.appName}`;
        return post("App_LoadingStatus", { Status: "Document_Loaded", DocumentLoadedTime: Date.now() - loadedAt });
      case "Error_Messages": case "Show_Menubar": case "Hide_Menubar": case "Show_Ruler": case "Hide_Ruler":
      case "Show_StatusBar": case "Hide_StatusBar": case "Show_Command": case "Hide_Command":
      case "Show_Menu_Item": case "Hide_Menu_Item": case "Show_Sidebar": case "Hide_Sidebar":
      case "Collapse_Notebookbar": case "Extend_Notebookbar": case "Show_NotebookTab": case "Hide_NotebookTab":
      case "Remove_Statusbar_Element": case "Insert_Button": case "Insert_ContextualButton":
      case "Hint_OnscreenKeyboard": case "Hint_NoOnscreenKeyboard":
        return; // chrome this plain-text client doesn't have
    }
    if (!hostReady) return console.error("PostMessage ignored: not ready.");
    if (msg.MessageId === "Grab_Focus") return textarea.focus();
    if (!appLoaded) return console.error(`Document not loaded yet; ignoring '${msg.MessageId}'.`);

    switch (msg.MessageId) {
      case "Set_Settings": break; // AlwaysActive: nothing to keep alive here
      case "Disable_Default_UIAction":
        if (v.action && v.disable !== undefined) disabledDefaults[v.action] = v.disable;
        break;
      case "Get_Views":
        post("Get_Views_Resp", [{ ViewId: 0, UserName: info.userFriendlyName, UserId: info.userId, UserExtraInfo: {}, Color: 0, ReadOnly: !writable, IsCurrentView: true }]);
        break;
      case "Reset_Access_Token":
        if (v.token) { token = v.token; tokenTtl = Number(v.ttl) || 0; scheduleTokenTimer(); }
        break;
      case "Action_Save":
        notifySave = Boolean(v.Notify);
        await save({ dontSaveIfUnmodified: Boolean(v.DontSaveIfUnmodified), extendedData: v.ExtendedData && encodeURIComponent(v.ExtendedData) });
        break;
      case "Action_Close": teardown(); break;
      case "Action_Fullscreen":
        document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.();
        break;
      case "Action_Print": if (!info.hidePrintOption) window.print(); break;
      case "Action_Export": post("Action_Save_Resp", { success: false, result: "unsupported" }); break;
      case "Action_InsertGraphic": case "Action_InsertMultimedia":
        if (v.url) insertText(v.url);
        break;
      case "Action_CompareDocuments": break; // no document comparison in a text box
      case "Action_InsertLink":
        if (v.url) insertText(v.text && v.text !== v.url ? `${v.text} (${v.url})` : v.url);
        break;
      case "Action_Paste":
        if (v.Mimetype && v.Data) insertText(String(v.Data));
        break;
      case "Action_Copy": {
        const sel = textarea.value.slice(textarea.selectionStart, textarea.selectionEnd);
        post("Action_Copy_Resp", { Mimetype: v.Mimetype ?? "text/plain", Data: sel });
        break;
      }
      case "Action_ShowBusy": setStatus(v.Label ?? "busy..."); break;
      case "Action_HideBusy": setStatus(modified ? "modified" : writable ? "editing" : "read only"); break;
      case "Get_Export_Formats": post("Get_Export_Formats_Resp", []); break;
      case "Get_Comments": post("Get_Comments_Resp", { Comments: [] }); break;
      case "Action_SaveAs": if (v.Filename != null) await saveAs(v.Filename, v.Notify); break;
      case "Action_Mention": showMentions(v.list ?? []); break;
      case "Action_ChangeUIMode": post("Action_ChangeUIMode_Resp", { Mode: v.Mode }); break;
      case "Send_UNO_Command": break; // no UNO here
    }
  });

  // Frame_Ready: the host answers with Host_PostmessageReady.
  post("App_LoadingStatus", { Status: "Frame_Ready", Features: { VersionStates: true } });
}
