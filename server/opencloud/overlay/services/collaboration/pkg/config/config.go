package config

import (
	"context"

	"github.com/opencloud-eu/opencloud/pkg/shared"
)

// Config combines all available configuration parts.
type Config struct {
	Commons *shared.Commons `yaml:"-"` // don't use this directly as configuration for a service

	Service Service `yaml:"-"`
	// App is the public provider identity registered with OpenCloud (one provider).
	App App `yaml:"app"`
	// Apps are the backend WOPI apps to discover and route to internally.
	// If empty, App is used as the single backend (backward compatible).
	Apps  []App `yaml:"apps"`
	Font  Font  `yaml:"font"`
	Store Store `yaml:"store"`

	TokenManager *TokenManager `yaml:"token_manager"`

	GRPC GRPC `yaml:"grpc"`
	HTTP HTTP `yaml:"http"`

	Wopi   Wopi   `yaml:"wopi"`
	CS3Api CS3Api `yaml:"cs3api"`

	LogLevel string `yaml:"loglevel" env:"OC_LOG_LEVEL;COLLABORATION_LOG_LEVEL" desc:"The log level. Valid values are: 'panic', 'fatal', 'error', 'warn', 'info', 'debug', 'trace'." introductionVersion:"1.0.0"`
	Debug    Debug  `yaml:"debug"`

	Context context.Context `yaml:"-"`
}

// Backends returns the configured backend apps. For backward compatibility,
// it falls back to the single App.
func (c *Config) Backends() []App {
	if len(c.Apps) > 0 {
		out := make([]App, 0, len(c.Apps))
		for _, a := range c.Apps {
			out = append(out, a.WithIDDefault())
		}
		return out
	}
	return []App{c.App.WithIDDefault()}
}

// BackendByID returns the backend app config for the given id/name.
func (c *Config) BackendByID(id string) (App, bool) {
	for _, a := range c.Backends() {
		if a.EffectiveID() == id {
			return a, true
		}
	}
	return App{}, false
}
