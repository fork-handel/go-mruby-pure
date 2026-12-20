package middleware

import (
	"github.com/golang-jwt/jwt/v5"
	"net/http"
	"net/url"
	"time"

	"github.com/opencloud-eu/opencloud/services/collaboration/pkg/config"
	"github.com/opencloud-eu/opencloud/services/collaboration/pkg/proofkeys"
	"github.com/rs/zerolog"
)

// ProofKeysMiddleware will verify the proof keys of the requests.
// This is a middleware that could be disabled / not set.
//
// Requests will fail with a 500 HTTP status if the verification fails.
// As said, this can be disabled (via configuration) if you want to skip
// the verification.
// The middleware requires hitting the "/hosting/discovery" endpoint of the
// WOPI app in order to get the keys. The keys will be cached in memory for
// 12 hours (or the configured value) before hitting the endpoint again to
// request new / updated keys.
func ProofKeysMiddleware(cfg *config.Config, next http.Handler) http.Handler {
	type handlerEntry struct {
		id      string
		handler proofkeys.Verifier
	}
	var handlers []handlerEntry
	for _, app := range cfg.Backends() {
		wopiDiscovery := app.Addr + "/hosting/discovery"
		insecure := app.Insecure
		cacheDuration, err := time.ParseDuration(app.ProofKeys.Duration)
		if err != nil {
			cacheDuration = 12 * time.Hour
		}
		handlers = append(handlers, handlerEntry{id: app.EffectiveID(), handler: proofkeys.NewVerifyHandler(wopiDiscovery, insecure, cacheDuration)})
	}
	if len(handlers) == 0 {
		wopiDiscovery := cfg.App.Addr + "/hosting/discovery"
		cacheDuration, err := time.ParseDuration(cfg.App.ProofKeys.Duration)
		if err != nil {
			cacheDuration = 12 * time.Hour
		}
		handlers = append(handlers, handlerEntry{id: cfg.App.EffectiveID(), handler: proofkeys.NewVerifyHandler(wopiDiscovery, cfg.App.Insecure, cacheDuration)})
	}

	pick := func(r *http.Request) proofkeys.Verifier {
		// Try to read app name from WOPI JWT claims (best-effort; token is validated later by auth middleware).
		accessToken := r.URL.Query().Get("access_token")
		if accessToken != "" && len(handlers) > 1 {
			// lightweight parse: look for AppName in token claims via jwt.ParseUnverified-equivalent
			// fallback to first handler if not determinable
			tok, _, err := new(jwt.Parser).ParseUnverified(accessToken, &Claims{})
			if err == nil {
				if claims, ok := tok.Claims.(*Claims); ok && claims.WopiContext.AppName != "" {
					for _, h := range handlers {
						if h.id == claims.WopiContext.AppName {
							return h.handler
						}
					}
				}
			}
		}
		return handlers[0].handler
	}

	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		logger := zerolog.Ctx(r.Context())

		// the url we need is the one being requested, but we need the
		// scheme and host, so we'll get those from the configured WOPISrc
		wopiSrcURL, _ := url.Parse(cfg.Wopi.WopiSrc)
		if cfg.Wopi.ProxyURL != "" {
			wopiSrcURL, _ = url.Parse(cfg.Wopi.ProxyURL)
		}
		currentURL, _ := url.Parse(r.URL.String())
		currentURL.Scheme = wopiSrcURL.Scheme
		currentURL.Host = wopiSrcURL.Host

		accessToken := r.URL.Query().Get("access_token")
		stamp := r.Header.Get("X-WOPI-TimeStamp")

		err := pick(r).Verify(
			accessToken,
			currentURL.String(),
			stamp,
			r.Header.Get("X-WOPI-Proof"),
			r.Header.Get("X-WOPI-ProofOld"),
			proofkeys.VerifyWithLogger(logger),
		)

		if err != nil {
			logger.Error().Err(err).Msg("ProofKeys verification failed")
			http.Error(w, http.StatusText(http.StatusInternalServerError), http.StatusInternalServerError)
			return
		}

		logger.Debug().Msg("ProofKeys verified")

		next.ServeHTTP(w, r)
	})
}
