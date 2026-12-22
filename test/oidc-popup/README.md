# oidc-popup

Reproduces the deployed setup: nginx in front of OpenCloud, with COOP/COEP on the
web bundle only. Used to test the sign-in popup flow.

    gh release download web-latest -R fork-handel/go-mruby-pure -p plaat-fm-web.tar.gz -O - | tar -xz -C web
    docker compose up -d
    # open http://localhost:8080, server http://localhost:8080, user admin / admin

## What we learned

- `expo-sqlite` on web needs `SharedArrayBuffer`, so the page needs `COOP: same-origin` + `COEP: credentialless`.
- The sign-in popup visits pages OpenCloud serves. If those lack COOP, the popup leaves the opener's browsing-context group: `window.opener` is null and `popup.closed` reads true.
- Already signed in at the IdP? It redirects straight to `/web-oidc-callback?code=…` with no sign-in screen. The popup has no opener, so the code never arrives and the page spins.
- `maybeCompleteAuthSession` falls back to `window.parent` (itself) and reports success. The callback page now checks `window.opener`, shows an error and closes after 5s.
- The opener polls the popup, sees "closed", and shows an error with Retry.
- The fix is COOP/COEP on every proxied OpenCloud location (`isolation` in `nginx.nix`). Put them in `nginx.conf`'s first `location` to verify.
- Dev avoids all this: Caddy adds the headers to every response.
