# syntax=docker/dockerfile:1
# Please use this Dockerfile only if
# you want to build an image from source without
# pnpm and Go installed on your dev machine.

# You can build OpenCloud using this Dockerfile
# by running following command:
# `docker build -t opencloud/opencloud:custom .`

# In most other cases you might want to run the
# following command instead:
# `make -C opencloud dev-docker`
# It will build a `opencloud/opencloud:dev` image for you
# and use your local pnpm and Go caches and therefore
# is a lot faster than the build steps below.


FROM quay.io/opencloudeu/nodejs-ci:24 AS generate

COPY ./ /opencloud/

# `node-generate-prod` is a noop in opencloud/Makefile; the loop over modules
# lives in the root Makefile, which .dockerignore excludes. Without this the
# binary embeds no idp/web assets and idp dies with "Could not open index
# template" (the upstream build only worked from a tree with prebuilt assets).
# web's `download-assets` starts with `git clean`, which fails here because
# .git is dockerignored, so its download is inlined.
WORKDIR /opencloud
RUN --mount=type=cache,target=/root/.local/share/pnpm/store \
    --mount=type=cache,target=/root/.cache \
    --mount=type=cache,target=/root/.npm \
    make -C services/idp node-generate-prod && \
    WEB_ASSETS_VERSION=$(sed -n 's/^WEB_ASSETS_VERSION = //p' services/web/Makefile) && \
    curl --fail -sSL "https://github.com/opencloud-eu/web/releases/download/${WEB_ASSETS_VERSION}/web.tar.gz" \
      | tar xzf - -C services/web/assets/core/

FROM quay.io/opencloudeu/golang-ci:1.26 AS build

# golang-ci:1.26 was repushed 2026-12-15 on Alpine 3.25 without pkg-config or
# vips headers, which the ENABLE_VIPS=true cgo build needs.
RUN apk add --no-cache pkgconf vips-dev

COPY --from=generate /opencloud /opencloud

WORKDIR /opencloud/opencloud
RUN --mount=type=cache,target=/go/pkg/mod \
    --mount=type=cache,target=/root/.cache/go-build \
    make go-generate build ENABLE_VIPS=true

FROM alpine:3.24

RUN apk add --no-cache attr ca-certificates curl ffmpeg mailcap tree vips && \
	echo 'hosts: files dns' >| /etc/nsswitch.conf

LABEL maintainer="OpenCloud GmbH <devops@opencloud.eu>" \
        org.opencontainers.image.title="OpenCloud" \
        org.opencontainers.image.vendor="OpenCloud GmbH" \
        org.opencontainers.image.authors="OpenCloud GmbH" \
        org.opencontainers.image.description="OpenCloud is a modern file-sync and share platform" \
        org.opencontainers.image.licenses="Apache-2.0" \
        org.opencontainers.image.documentation="https://github.com/opencloud-eu/opencloud" \
        org.opencontainers.image.source="https://github.com/opencloud-eu/opencloud"

ENTRYPOINT ["/usr/bin/opencloud"]
CMD ["server"]

COPY --from=build /opencloud/opencloud/bin/opencloud /usr/bin/opencloud
