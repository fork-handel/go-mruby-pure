#!/bin/sh
# Configures Stalwart after it has booted (dev only): finishes first-run setup if the server is still in bootstrap
# mode, points its OIDC directory at app-store2's /stalwart provider, and sends its log to stdout. Safe to re-run.
#
# Usage: server/stalwart/bootstrap.sh        (with `docker compose up -d stalwart app-store2` already running)
set -eu

URL="${STALWART_URL:-http://127.0.0.1:18107}"
# STALWART_RECOVERY_ADMIN in docker-compose.yaml.
ADMIN="${STALWART_ADMIN:-admin:dev-only-stalwart-admin}"
HOSTNAME_="${STALWART_HOSTNAME:-mail.localhost}"
DOMAIN="${STALWART_DOMAIN:-localhost}"
# Stalwart is on the host network (docker-compose.yaml), as is app-store2; this is the exact `issuer` of its discovery document.
ISSUER="${STALWART_ISSUER:-http://127.0.0.1:18003/stalwart}"
AUDIENCE="${STALWART_AUDIENCE:-stalwart}"

jmap() {
  curl -fsS -u "$ADMIN" -X POST "$URL/jmap" -H 'content-type: application/json' \
    -d "{\"using\":[\"urn:ietf:params:jmap:core\",\"urn:stalwart:jmap\"],\"methodCalls\":[[\"$1\",$2,\"0\"]]}"
}
# First object id of a type.
first_id() { jmap "x:$1/get" '{}' | sed -n 's/.*"id":"\([^"]*\)".*/\1/p' | head -n 1; }

printf 'waiting for Stalwart'
until curl -fsS -o /dev/null -u "$ADMIN" "$URL/jmap/session" 2>/dev/null; do printf .; sleep 2; done
echo

# Bootstrap mode is the only state in which x:Bootstrap/get lists the singleton.
if jmap x:Bootstrap/get '{}' | grep -q '"defaultHostname"'; then
  echo "first-run setup: $HOSTNAME_ / $DOMAIN"
  jmap x:Bootstrap/set "{\"update\":{\"singleton\":{
    \"defaultHostname\":\"$HOSTNAME_\",\"defaultDomain\":\"$DOMAIN\",
    \"requestTlsCertificate\":false,\"generateDkimKeys\":false,
    \"directory\":{\"@type\":\"Oidc\",\"description\":\"plaat.fm\",\"issuerUrl\":\"$ISSUER\",
      \"claimUsername\":\"preferred_username\",\"usernameDomain\":\"$DOMAIN\",\"claimName\":\"name\",
      \"acceptedAudiences\":{\"$AUDIENCE\":true},\"unscopedTokens\":\"reject\"}}}}" >/dev/null
  printf 'restarting into the configured server'
  until curl -fsS -o /dev/null -u "$ADMIN" "$URL/jmap/session" 2>/dev/null && ! jmap x:Bootstrap/get '{}' | grep -q '"defaultHostname"'; do printf .; sleep 2; done
  echo
fi

dir=$(first_id Directory)
echo "oidc directory $dir -> $ISSUER"
jmap x:Directory/set "{\"update\":{\"$dir\":{\"issuerUrl\":\"$ISSUER\",\"usernameDomain\":\"$DOMAIN\",\"acceptedAudiences\":{\"$AUDIENCE\":true}}}}" >/dev/null

tracer=$(first_id Tracer)
echo "tracer $tracer -> stdout"
jmap x:Tracer/set "{\"update\":{\"$tracer\":{\"@type\":\"Stdout\",\"level\":\"debug\",\"ansi\":false,\"enable\":true}}}" >/dev/null
# Host networking: the listeners bind the host's ports directly, so they take the 181xx ones. The admin one (http) is
# last, so that nothing after it needs the old address; a restart applies them.
python3 - "$URL" "$ADMIN" <<'PY'
import base64, json, sys, urllib.request
url, admin = sys.argv[1], sys.argv[2]
def call(method, args):
    req = urllib.request.Request(url + "/jmap", json.dumps({"using": ["urn:ietf:params:jmap:core", "urn:stalwart:jmap"], "methodCalls": [[method, args, "0"]]}).encode(),
        {"content-type": "application/json", "authorization": "Basic " + base64.b64encode(admin.encode()).decode()})
    return json.load(urllib.request.urlopen(req))["methodResponses"][0][1]
ports = {"smtp": 18101, "submissions": 18102, "imaps": 18103, "pop3s": 18104, "sieve": 18105, "https": 18106, "http": 18107}
listeners = {l["name"]: l for l in call("x:NetworkListener/get", {})["list"]}
for name in ports:
    l = listeners[name]; want = {"[::]:%d" % ports[name]: True}
    if l["bind"] != want:
        print("listener %s -> %d" % (name, ports[name]))
        call("x:NetworkListener/set", {"update": {l["id"]: {"bind": want}}})
PY
echo done
