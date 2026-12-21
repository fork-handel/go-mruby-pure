import html
import json
import os
import ssl
import urllib.error
import urllib.parse
import urllib.request
import uuid
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

PORT = int(os.environ.get("PORT", "9101"))
NAME = os.environ.get("APP_NAME", "StoreOne")
BASE = os.environ.get("BASE_URL", f"http://127.0.0.1:{PORT}")
EXTS = [e.strip().lstrip('.') for e in os.environ.get("EXTENSIONS", "txt,csv").split(",") if e.strip()]

def discovery():
    actions = []
    for ext in EXTS:
        for action in ("view", "edit"):
            actions.append(
                f'        <action name="{action}" ext="{ext}" urlsrc="{BASE}/{action}?&lt;ui=UI_LLCC&amp;&gt;"/>'
            )
    actions_xml = "\n".join(actions)
    return f"""<?xml version="1.0" encoding="utf-8"?>
<wopi-discovery>
  <net-zone name="external-https">
    <app name="{NAME}" favIconUrl="{BASE}/icon.png">
{actions_xml}
    </app>
  </net-zone>
</wopi-discovery>"""


# The WOPI host is OpenCloud's collaboration service behind a self-signed dev
# certificate, so verification is off. This is a test app, not a product.
CTX = ssl.create_default_context()
CTX.check_hostname = False
CTX.verify_mode = ssl.CERT_NONE


def wopi(src, token, path="", method="GET", body=None, headers=None):
    """One WOPI call. Returns (status, headers, body); never raises on HTTP errors."""
    parts = urllib.parse.urlsplit(src)
    query = urllib.parse.parse_qsl(parts.query)
    query.append(("access_token", token))
    url = urllib.parse.urlunsplit(
        (parts.scheme, parts.netloc, parts.path.rstrip("/") + path, urllib.parse.urlencode(query), "")
    )
    req = urllib.request.Request(url, data=body, method=method, headers=headers or {})
    try:
        with urllib.request.urlopen(req, context=CTX, timeout=15) as r:
            return r.status, dict(r.headers), r.read()
    except urllib.error.HTTPError as e:
        return e.code, dict(e.headers), e.read()


PAGE = """<!doctype html>
<html><head><meta charset="utf-8"><title>{name}</title>
<style>
 html,body{{height:100%;margin:0;font:14px system-ui,sans-serif;background:#222;color:#eee}}
 body{{display:flex;flex-direction:column}}
 header{{display:flex;gap:12px;align-items:center;padding:8px 12px;background:#333}}
 header b{{flex:1}} #status{{opacity:.7}}
 textarea{{flex:1;border:0;padding:12px;background:#1b1b1b;color:#eee;font:13px ui-monospace,monospace;resize:none}}
 button{{padding:4px 14px}}
</style></head><body>
<header><b>{app}: {name}</b><span id="status">{mode}</span>{save}</header>
<textarea id="t" {readonly}>{content}</textarea>
<script>
const SRC={src}, TOKEN={token};
const status=document.getElementById("status");
async function save(){{
  status.textContent="saving...";
  const r=await fetch("/save",{{method:"POST",headers:{{"content-type":"application/json"}},
    body:JSON.stringify({{src:SRC,token:TOKEN,content:document.getElementById("t").value}})}});
  status.textContent=r.ok?"saved":"save failed: "+r.status+" "+await r.text();
}}
document.getElementById("save")?.addEventListener("click",save);
</script></body></html>"""


def js(value):
    # Safe inside <script>: json.dumps plus the one sequence that ends the tag.
    return json.dumps(value).replace("</", "<\\/")


class H(BaseHTTPRequestHandler):
    def reply(self, code, body, ctype="text/plain"):
        if isinstance(body, str):
            body = body.encode()
        self.send_response(code)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def form(self):
        length = int(self.headers.get("Content-Length") or 0)
        raw = self.rfile.read(length).decode() if length else ""
        if "json" in (self.headers.get("Content-Type") or ""):
            return json.loads(raw or "{}")
        return {k: v[0] for k, v in urllib.parse.parse_qs(raw).items()}

    def do_GET(self):
        path = urllib.parse.urlsplit(self.path).path
        if path.startswith("/hosting/discovery"):
            self.reply(200, discovery(), "application/xml")
        elif path == "/healthz":
            self.reply(200, "ok")
        elif path in ("/view", "/edit"):
            # WOPI hosts may GET with the token in the query; OpenCloud POSTs it.
            q = dict(urllib.parse.parse_qsl(urllib.parse.urlsplit(self.path).query))
            self.open(path, q)
        else:
            self.reply(404, "not found")

    def do_POST(self):
        path = urllib.parse.urlsplit(self.path).path
        q = dict(urllib.parse.parse_qsl(urllib.parse.urlsplit(self.path).query))
        if path in ("/view", "/edit"):
            self.open(path, {**q, **self.form()})
        elif path == "/save":
            self.save(self.form())
        else:
            self.reply(404, "not found")

    def open(self, path, params):
        src, token = params.get("WOPISrc", ""), params.get("access_token", "")
        if not src or not token:
            return self.reply(400, "WOPISrc and access_token are required")
        status, _, info = wopi(src, token)
        if status != 200:
            return self.reply(502, f"CheckFileInfo failed: {status} {info[:300]!r}")
        info = json.loads(info)
        status, _, content = wopi(src, token, "/contents")
        if status != 200:
            return self.reply(502, f"GetFile failed: {status} {content[:300]!r}")
        writable = path == "/edit" or bool(info.get("UserCanWrite"))
        writable = writable and bool(info.get("UserCanWrite"))
        body = PAGE.format(
            app=html.escape(NAME), name=html.escape(info.get("BaseFileName", "")),
            mode="editing" if writable else "read only",
            save='<button id="save">Save</button>' if writable else "",
            readonly="" if writable else "readonly",
            content=html.escape(content.decode("utf-8", "replace")),
            src=js(src), token=js(token),
        )
        self.reply(200, body, "text/html; charset=utf-8")

    def save(self, data):
        src, token = data.get("src", ""), data.get("token", "")
        content = data.get("content", "").encode()
        lock = {"X-WOPI-Lock": str(uuid.uuid4())}
        status, _, body = wopi(src, token, method="POST", headers={"X-WOPI-Override": "LOCK", **lock})
        if status != 200:
            return self.reply(502, f"Lock failed: {status} {body[:300]!r}")
        try:
            status, _, body = wopi(src, token, "/contents", method="POST", body=content,
                                   headers={"X-WOPI-Override": "PUT", **lock})
        finally:
            wopi(src, token, method="POST", headers={"X-WOPI-Override": "UNLOCK", **lock})
        if status != 200:
            return self.reply(502, f"PutFile failed: {status} {body[:300]!r}")
        self.reply(200, "ok")

    def log_message(self, fmt, *args):
        print(fmt % args, flush=True)

if __name__ == "__main__":
    print(f"{NAME} listening on :{PORT} base={BASE} exts={EXTS}", flush=True)
    ThreadingHTTPServer(("0.0.0.0", PORT), H).serve_forever()
