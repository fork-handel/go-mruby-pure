// StoreImages' editor view, bundled by Metro (served at /image-editor.bundle).
//
// The same host contract as editor.js (Collabora's: App_LoadingStatus ->
// Host_PostmessageReady -> Document_Loaded over postMessage, storage through
// the /wopi/* proxy on the Metro server), with an image where that one has a
// textarea. The file arrives as base64, is drawn on a canvas, edited there,
// and PutFile's the canvas back in the file's own format.
// The declaration the host reads: the endpoint (`/<id>`), the discovery entry and the claims are this.
exports.app = { id: "image", name: "StoreImage", extensions: ["png", "jpg", "jpeg", "gif", "webp"], binary: true };
// The server only reads the declaration above; the rest is the app, which runs in the browser.
if (typeof window !== "undefined") {
  const store = window.__STORE__;
  const info = store.info;

  const style = document.createElement("style");
  style.textContent = `
  html,body{margin:0;height:100%;background:#1b1b1b;color:#eee;font:13px system-ui}
  body{display:flex;flex-direction:column}
  header{display:flex;gap:8px;align-items:center;padding:8px 12px;background:#333;flex-wrap:wrap}
  header b{margin-right:auto}
  button{background:#1b1b1b;color:#eee;border:1px solid #444;border-radius:4px;padding:4px 10px;cursor:pointer}
  button.primary{background:#4f8cff;border-color:#4f8cff}
  button:disabled{opacity:.4;cursor:default}
  main{flex:1;display:flex;align-items:center;justify-content:center;overflow:auto;padding:12px}
  canvas{max-width:100%;max-height:100%;background:repeating-conic-gradient(#2a2a2a 0 25%,#222 0 50%) 0 0/16px 16px}
  #closed{margin:auto;opacity:.7}`;
  document.head.appendChild(style);

  const ext = (store.fileName.split(".").pop() || "png").toLowerCase();
  const mime = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", gif: "image/png", webp: "image/webp" }[ext] ?? "image/png";

  let writable = store.writable;
  let modified = false;
  let everModified = false;
  let closed = false;
  let token = store.token;
  let timestamp = store.lastModified;
  let notifySave = false;
  let hostReady = false;
  let appLoaded = false;
  const disabledDefaults = {};

  const canvas = document.createElement("canvas");
  const g = canvas.getContext("2d");
  const status = document.createElement("span");
  const setStatus = (t) => { status.textContent = t; };
  const header = document.createElement("header");
  const title = document.createElement("b");
  title.textContent = store.breadcrumbName || store.fileName;
  header.append(title, status);
  const main = document.createElement("main");
  main.append(canvas);
  document.body.append(header, main);

  const buttons = [];
  function addButton(label, onClick, cls = "") {
    const b = document.createElement("button");
    b.textContent = label;
    b.className = cls;
    b.onclick = onClick;
    header.append(b);
    buttons.push(b);
    return b;
  }

  // ---- the image ----
  const image = new Image();
  image.onload = () => {
    canvas.width = image.naturalWidth;
    canvas.height = image.naturalHeight;
    g.drawImage(image, 0, 0);
    setStatus(writable ? "editing" : store.lockFailure ? `read only (${store.lockFailure})` : "read only");
    appLoaded = true;
    post("App_LoadingStatus", { Status: "Document_Loaded" });
  };
  image.onerror = () => setStatus("could not read the image");
  image.src = `data:${mime};base64,${store.content}`;

  function edit(draw, width = canvas.width, height = canvas.height) {
    if (!writable) return;
    const copy = document.createElement("canvas");
    copy.width = canvas.width;
    copy.height = canvas.height;
    copy.getContext("2d").drawImage(canvas, 0, 0);
    canvas.width = width;
    canvas.height = height;
    g.save();
    draw(copy);
    g.restore();
    setModified(true);
  }

  if (writable) {
    addButton("Rotate", () => edit((src) => {
      g.translate(canvas.width / 2, canvas.height / 2);
      g.rotate(Math.PI / 2);
      g.drawImage(src, -src.width / 2, -src.height / 2);
    }, canvas.height, canvas.width));
    addButton("Flip", () => edit((src) => {
      g.translate(canvas.width, 0);
      g.scale(-1, 1);
      g.drawImage(src, 0, 0);
    }));
    addButton("Invert", () => edit((src) => {
      g.drawImage(src, 0, 0);
      const d = g.getImageData(0, 0, canvas.width, canvas.height);
      for (let i = 0; i < d.data.length; i += 4) {
        d.data[i] = 255 - d.data[i];
        d.data[i + 1] = 255 - d.data[i + 1];
        d.data[i + 2] = 255 - d.data[i + 2];
      }
      g.putImageData(d, 0, 0);
    }));
    addButton("Save", () => uiSave("toolbar"), "primary");
  }
  addButton("Close", () => uiClose());

  // ---- postMessage ----
  const parentOrigin = (() => {
    try { if (location.ancestorOrigins?.[0]) return location.ancestorOrigins[0]; } catch {}
    try { return new URL(document.referrer).origin; } catch {}
    return "";
  })();

  function post(id, values = {}) {
    if (window.parent === window.self) return;
    if (id === "Action_Save_Resp") {
      if (!notifySave) return;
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

  const bytes = () => canvas.toDataURL(mime).split(",")[1];

  function setModified(m) {
    if (m === modified) return;
    modified = m;
    everModified = everModified || m;
    setStatus(m ? "modified" : "saved");
    post("Doc_ModifiedStatus", { Modified: m });
  }

  async function save({ autosave = false, exitSave = false, dontSaveIfUnmodified = false } = {}) {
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
      r = await op("save", { content: bytes(), encoding: "base64", timestamp, autosave, exitSave, modifiedByUser: modified });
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

  function uiClose() {
    post("close", { EverModified: everModified, Deprecated: true });
    post("UI_Close", { EverModified: everModified });
    if (!disabledDefaults.UI_Close) teardown();
  }

  async function teardown() {
    if (closed) return;
    closed = true;
    clearInterval(refresh);
    if (writable && store.lock) {
      if (modified) await save({ exitSave: true });
      await op("unlock", {}).catch(() => {});
    } else if (writable && modified) {
      await save({ exitSave: true });
    }
    main.remove();
    header.remove();
    const gone = document.createElement("div");
    gone.id = "closed";
    gone.textContent = "Document closed";
    document.body.append(gone);
    post("Session_Closed", {});
  }

  // The lock the host granted at load runs out; keep it for as long as the page is open.
  const refresh = setInterval(() => {
    if (!closed && writable && store.lock) op("refresh", {}).catch(() => {});
  }, 10 * 60 * 1000);

  // ---- host -> client messages ----
  window.addEventListener("message", async (e) => {
    if (!originAllowed(e)) return;
    let msg;
    try { msg = JSON.parse(e.data); } catch { return; }
    const v = msg.Values ?? {};
    switch (msg.MessageId) {
      case "Host_PostmessageReady":
        hostReady = true;
        if (appLoaded) post("App_LoadingStatus", { Status: "Document_Loaded" });
        return;
      case "Close_Session": return teardown();
      case "Get_User_State": return;
    }
    if (!hostReady || !appLoaded) return;
    switch (msg.MessageId) {
      case "Disable_Default_UIAction":
        if (v.action && v.disable !== undefined) disabledDefaults[v.action] = v.disable;
        break;
      case "Reset_Access_Token":
        if (v.token) token = v.token;
        break;
      case "Action_Save":
        notifySave = Boolean(v.Notify);
        await save({ dontSaveIfUnmodified: Boolean(v.DontSaveIfUnmodified) });
        break;
      case "Action_Close": teardown(); break;
      case "Action_Print": if (!info.hidePrintOption) window.print(); break;
    }
  });

  // leaving the page without Close: exit-save + unlock, atomically, via beacon
  window.addEventListener("pagehide", () => {
    if (closed || !writable) return;
    closed = true;
    const body = { src: store.src, token, lock: store.lock };
    if (modified) {
      navigator.sendBeacon("/wopi/save", new Blob(
        [JSON.stringify({ ...body, content: bytes(), encoding: "base64", timestamp, exitSave: true, modifiedByUser: true, unlockAfter: true })],
        { type: "application/json" },
      ));
    } else if (store.lock) {
      navigator.sendBeacon("/wopi/unlock", new Blob([JSON.stringify(body)], { type: "application/json" }));
    }
  });

  // Frame_Ready: the host answers with Host_PostmessageReady.
  post("App_LoadingStatus", { Status: "Frame_Ready", Features: { VersionStates: true } });
}
