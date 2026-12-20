# syntax=docker/dockerfile:1

# Build context is expected to be the server/ directory (../ from here),
# because go.mod replaces github.com/opencloud-eu/opencloud with ../opencloud/upstream.
#
#   docker build -f app-controller/Dockerfile -t app-controller .
#   (from server/)

FROM golang:1.26-bookworm AS build

WORKDIR /src

# Local module referenced by go.mod replace.
COPY opencloud/upstream opencloud/upstream

COPY app-controller/go.mod app-controller/go.sum app-controller/
WORKDIR /src/app-controller
RUN --mount=type=cache,target=/go/pkg/mod \
    --mount=type=cache,target=/root/.cache/go-build \
    go mod download

COPY app-controller/ .
RUN --mount=type=cache,target=/go/pkg/mod \
    --mount=type=cache,target=/root/.cache/go-build \
    CGO_ENABLED=0 GOOS=linux go build -trimpath -ldflags="-s -w" -o /out/app-controller ./cmd

FROM gcr.io/distroless/static-debian12:nonroot

COPY --from=build /out/app-controller /usr/bin/app-controller

EXPOSE 9164 9165
ENTRYPOINT ["/usr/bin/app-controller"]
CMD ["server"]
