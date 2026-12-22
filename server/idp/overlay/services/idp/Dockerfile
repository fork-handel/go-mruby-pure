# syntax=docker/dockerfile:1
# Branded idp web UI. Build context is upstream/services/idp with ./overlay
# copied over it (`rake build`); the assets it writes to ./dist are what IDP_ASSET_PATH points at.
#
# The lockfile is copied alone first, so the slow `pnpm install` layer is
# reused until the dependencies change; a branding edit only reruns the build.

FROM quay.io/opencloudeu/nodejs-ci:24 AS build
WORKDIR /idp

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN --mount=type=cache,target=/root/.local/share/pnpm/store \
    --mount=type=cache,target=/root/.cache \
    pnpm install --frozen-lockfile

COPY . .
RUN --mount=type=cache,target=/root/.cache \
    pnpm build && \
    mkdir -p assets/identifier/static && \
    cp src/images/favicon.svg src/images/icon-lilac.svg public/static/wordmark.svg assets/identifier/static/

# `rake build` writes this stage to ../../dist.
FROM scratch
COPY --from=build /idp/assets /
