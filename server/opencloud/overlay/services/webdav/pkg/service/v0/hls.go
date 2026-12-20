package svc

import (
	"errors"
	"fmt"
	"net/http"
	"strconv"
	"time"

	gatewayv1beta1 "github.com/cs3org/go-cs3apis/cs3/gateway/v1beta1"
	"github.com/go-chi/chi/v5"
	revactx "github.com/opencloud-eu/reva/v2/pkg/ctx"
	"github.com/opencloud-eu/reva/v2/pkg/rgrpc/todo/pool"

	"github.com/opencloud-eu/opencloud/pkg/log"
	"github.com/opencloud-eu/opencloud/services/webdav/pkg/config"
	"github.com/opencloud-eu/opencloud/services/webdav/pkg/dav/requests"
	"github.com/opencloud-eu/opencloud/services/webdav/pkg/hls"
	hlscache "github.com/opencloud-eu/opencloud/services/webdav/pkg/hls/cache"
	hlsworkflow "github.com/opencloud-eu/opencloud/services/webdav/pkg/hls/workflow"
)

// hlsWorkflowRef lets service.go hold the workflow without a new import there.
type hlsWorkflowRef = hlsworkflow.Workflow

// newHLSWorkflow wires the HLS pipeline. Its cache and limits are separate from
// the thumbnail ones: a film's segments are gigabytes against a thumbnail's
// kilobytes.
func newHLSWorkflow(conf *config.Config, logger log.Logger, gatewaySelector pool.Selectable[gatewayv1beta1.GatewayAPIClient]) (*hlsworkflow.Workflow, error) {
	maxInputSize, err := parseHLSSize(conf.HLS.MaxInputFileSize)
	if err != nil {
		return nil, fmt.Errorf("parse HLS max input file size: %w", err)
	}

	timeout, err := time.ParseDuration(conf.HLS.Timeout)
	if err != nil {
		return nil, fmt.Errorf("parse HLS timeout: %w", err)
	}

	targetDuration, err := time.ParseDuration(conf.HLS.SegmentDuration)
	if err != nil {
		return nil, fmt.Errorf("parse HLS segment duration: %w", err)
	}

	cache, err := hlscache.New(conf.HLS.CacheBackend, conf.HLS.CacheDir, hlscache.BuildS3CacheConfig(
		conf.HLS.CacheS3Bucket,
		conf.HLS.CacheS3Region,
		conf.HLS.CacheS3Endpoint,
		conf.HLS.CacheS3AccessKey,
		conf.HLS.CacheS3SecretKey,
	))
	if err != nil {
		return nil, err
	}

	// No timeout on this client: ffmpeg holds a ranged response open while it
	// reads, and a range of a large file legitimately takes a while.
	httpClient := &http.Client{}

	return hlsworkflow.NewWorkflow(
		hlsworkflow.WithCache(cache),
		hlsworkflow.WithMaxInputSize(maxInputSize),
		hlsworkflow.WithSourceTypes(hls.NewSourceTypes(conf.HLS.AdditionalSourceTypes)),
		hlsworkflow.WithTargetDuration(targetDuration),
		hlsworkflow.WithTimeout(timeout),
		hlsworkflow.WithWebdavNamespace(conf.WebdavNamespace),
		hlsworkflow.WithLogger(logger),
		hlsworkflow.WithStater(hlsworkflow.NewGatewayStater(gatewaySelector)),
		hlsworkflow.WithSpaceLookup(hlsworkflow.NewGatewaySpaceLookup(gatewaySelector)),
		hlsworkflow.WithUserResolver(hlsworkflow.NewGatewayUserResolver(gatewaySelector)),
		hlsworkflow.WithExecutor(hlsworkflow.NewFfmpegExecutor(
			conf.HLS.FfmpegBinary,
			conf.HLS.FfprobeBinary,
			conf.HLS.Concurrency,
			conf.HLS.ThreadsPerJob,
		)),
		hlsworkflow.WithSourceServer(hlsworkflow.NewSourceServer(
			hlsworkflow.NewGatewayRangeDownloader(gatewaySelector, httpClient),
			logger,
		)),
	)
}

// parseHLSSize reads a size with the usual abbreviations, e.g. 20GB.
func parseHLSSize(size string) (uint64, error) {
	if size == "" {
		return 0, nil
	}

	units := []struct {
		suffix string
		factor uint64
	}{
		{"GiB", 1 << 30}, {"MiB", 1 << 20}, {"KiB", 1 << 10},
		{"GB", 1e9}, {"MB", 1e6}, {"KB", 1e3}, {"B", 1},
	}
	for _, unit := range units {
		if len(size) > len(unit.suffix) && size[len(size)-len(unit.suffix):] == unit.suffix {
			n, err := strconv.ParseFloat(size[:len(size)-len(unit.suffix)], 64)
			if err != nil {
				return 0, err
			}
			return uint64(n * float64(unit.factor)), nil
		}
	}

	return strconv.ParseUint(size, 10, 64)
}

// The dispatchers below sit on the DAV routes instead of the thumbnail handlers,
// because chi routes on the path and these artifacts are told apart by a query
// parameter on the file's own URL.

func (g Webdav) SpacesThumbnailOrHLS(w http.ResponseWriter, r *http.Request) {
	if r.URL.Query().Has("hls") {
		g.HLS(w, r)
		return
	}
	g.SpacesThumbnail(w, r)
}

func (g Webdav) ThumbnailOrHLS(w http.ResponseWriter, r *http.Request) {
	if r.URL.Query().Has("hls") {
		g.HLS(w, r)
		return
	}
	g.Thumbnail(w, r)
}

func (g Webdav) PublicThumbnailOrHLS(w http.ResponseWriter, r *http.Request) {
	if r.URL.Query().Has("hls") {
		g.PublicHLS(w, r)
		return
	}
	g.PublicThumbnail(w, r)
}

func (g Webdav) PublicThumbnailHeadOrHLS(w http.ResponseWriter, r *http.Request) {
	if r.URL.Query().Has("hls") {
		g.PublicHLSHead(w, r)
		return
	}
	g.PublicThumbnailHead(w, r)
}

// HLS serves one HLS artifact for an authenticated DAV path.
func (g Webdav) HLS(w http.ResponseWriter, r *http.Request) {
	logger := g.log.SubloggerWithRequestID(r.Context())

	req, ok := g.parseHLSRequest(w, r, logger)
	if !ok {
		return
	}

	g.writeHLS(w, r, req, r.Header.Get(revactx.TokenHeader), logger)
}

// PublicHLS serves one HLS artifact for a file behind a public link.
func (g Webdav) PublicHLS(w http.ResponseWriter, r *http.Request) {
	logger := g.log.SubloggerWithRequestID(r.Context())

	req, ok := g.parseHLSRequest(w, r, logger)
	if !ok {
		return
	}

	auth, err := hlsworkflow.ResolvePublicLinkAuth(r.Context(), r, chi.URLParam(r, "token"), g.gatewaySelector)
	if err != nil {
		g.handleHLSError(w, r, err, req.Filename, logger, "hls public link auth")
		return
	}

	g.writeHLS(w, r, req, auth, logger)
}

// PublicHLSHead answers a HEAD for a file behind a public link without
// generating anything.
func (g Webdav) PublicHLSHead(w http.ResponseWriter, r *http.Request) {
	logger := g.log.SubloggerWithRequestID(r.Context())

	req, ok := g.parseHLSRequest(w, r, logger)
	if !ok {
		return
	}

	auth, err := hlsworkflow.ResolvePublicLinkAuth(r.Context(), r, chi.URLParam(r, "token"), g.gatewaySelector)
	if err != nil {
		g.handleHLSError(w, r, err, req.Filename, logger, "hls public link auth")
		return
	}

	if err := g.hlsWorkflow.Head(r.Context(), req, auth, logger); err != nil {
		g.handleHLSError(w, r, err, req.Filename, logger, "hls head check")
		return
	}

	w.WriteHeader(http.StatusOK)
}

func (g Webdav) parseHLSRequest(w http.ResponseWriter, r *http.Request, logger log.Logger) (*requests.HLSRequest, bool) {
	if g.hlsWorkflow == nil {
		http.NotFound(w, r)
		return nil, false
	}

	req, err := requests.ParseHLSRequest(r)
	if err != nil {
		logger.Debug().Err(err).Msg("could not create HLS request")
		renderError(w, r, errBadRequest(err.Error()))
		return nil, false
	}

	return req, true
}

func (g Webdav) writeHLS(w http.ResponseWriter, r *http.Request, req *requests.HLSRequest, auth string, logger log.Logger) {
	artifact, err := g.hlsWorkflow.Execute(r.Context(), req, auth, logger)
	if err != nil {
		g.handleHLSError(w, r, err, req.Filename, logger, "hls")
		return
	}

	w.Header().Set("Content-Type", artifact.ContentType)
	w.Header().Set("Content-Length", strconv.Itoa(len(artifact.Data)))
	w.Header().Set("X-Content-Type-Options", "nosniff")
	w.WriteHeader(http.StatusOK)
	_, _ = w.Write(artifact.Data)
}

// handleHLSError maps a workflow error onto the response. The 425 for a file
// still being processed and the 429 with Retry-After are what make a player
// retry rather than give up.
func (g Webdav) handleHLSError(w http.ResponseWriter, r *http.Request, err error, filename string, logger log.Logger, step string) {
	var busy *hlsworkflow.GeneratorBusyError

	logger = log.Logger{Logger: logger.With().Str("step", step).Logger()}

	switch {
	case errors.Is(err, hlsworkflow.ErrPlanPending):
		addRetryAfterHeader(w)
		renderError(w, r, errTooEarly("the video is still being prepared"))
	case errors.Is(err, hlsworkflow.ErrFileProcessing):
		addRetryAfterHeader(w)
		renderError(w, r, errTooEarly("file is being processed"))
	case errors.As(err, &busy):
		logger.Debug().Err(err).Msg("hls transcoder is busy")
		w.Header().Set("Retry-After", strconv.Itoa(max(busy.RetryAfterSeconds, 1)))
		renderError(w, r, errTooManyRequests("the hls transcoder is busy"))
	case errors.Is(err, hlsworkflow.ErrSourceTooLarge):
		renderError(w, r, errPermissionDenied(hlsworkflow.ErrSourceTooLarge.Error()))
	case errors.Is(err, hlsworkflow.ErrPermissionDenied):
		renderError(w, r, errPermissionDenied(hlsworkflow.ErrPermissionDenied.Error()))
	case errors.Is(err, hlsworkflow.ErrNotAFile):
		renderError(w, r, errBadRequest("Unsupported file type"))
	case errors.Is(err, hlsworkflow.ErrUnknownArtifact):
		renderError(w, r, errBadRequest("Unknown HLS artifact"))
	case errors.Is(err, hlsworkflow.ErrNotFound),
		errors.Is(err, hlsworkflow.ErrUnsupportedFileType),
		errors.Is(err, hlsworkflow.ErrNoVideoStream):
		renderError(w, r, errNotFound(notFoundMsg(filename)))
	default:
		logger.Error().Err(err).Msg("failed")
		renderError(w, r, errInternalError("could not generate HLS artifact"))
	}
}
