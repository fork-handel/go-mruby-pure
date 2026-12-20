package debug

import (
	"context"

	"plaat.fm/app-controller/pkg/config"
	"github.com/opencloud-eu/opencloud/pkg/log"
)

type Option func(o *Options)

type Options struct {
	Logger  log.Logger
	Context context.Context
	Config  *config.Config
}
