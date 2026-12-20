import os
from http.server import BaseHTTPRequestHandler, HTTPServer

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

class H(BaseHTTPRequestHandler):
    def do_GET(self):
        if self.path.startswith("/hosting/discovery"):
            body = discovery().encode()
            self.send_response(200)
            self.send_header("Content-Type", "application/xml")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
        elif self.path == "/healthz":
            body = b"ok"
            self.send_response(200)
            self.send_header("Content-Type", "text/plain")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
        else:
            body = b"not found"
            self.send_response(404)
            self.send_header("Content-Type", "text/plain")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)

    def log_message(self, fmt, *args):
        print(fmt % args, flush=True)

if __name__ == "__main__":
    print(f"{NAME} listening on :{PORT} base={BASE} exts={EXTS}", flush=True)
    HTTPServer(("0.0.0.0", PORT), H).serve_forever()
