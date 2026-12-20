# syntax=docker/dockerfile:1
#
# Same two-stage shape as ~/infra/kremlin/ns/production/plaat.fm/Dockerfile,
# without its JS stage: nothing here is built from node.
#
# libssl-dev is the one that matters: ratalada pulls async-http ->
# io-endpoint -> the openssl gem, which compiles against the headers. Without
# it the build dies at `checking for openssl/ssl.h... no`. Only the -dev half
# is new -- ruby:3.4-slim already ships the runtime libssl it links.

ARG RUBY_VERSION=3.4
ARG NODE_VERSION=24

# The pages are the __END__ blocks of app/**/*.rb, so vite reads app/ as well
# as frontend/; public/_apps/tasks/vite is what vite_javascript_tag looks the
# entrypoint up in, and without it every page is a ViteRuby::MissingEntrypointError.
FROM docker.io/library/node:${NODE_VERSION}-bookworm-slim AS jsbuild
WORKDIR /app

# One bundle for every group: vite.config.ts globs app/(*)/**/*.rb and keys
# each page by its group, so the apps share this image, this container and
# these assets. Where they land is config/vite.json's publicOutputDir.

RUN --mount=type=cache,target=/root/.npm \
    npm install -g pnpm@10

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN --mount=type=cache,target=/root/.local/share/pnpm/store \
    pnpm install --frozen-lockfile

COPY . .
RUN pnpm exec vite build --mode production

FROM docker.io/library/ruby:${RUBY_VERSION}-slim AS gems
WORKDIR /app

ENV BUNDLE_DEPLOYMENT=1 \
    BUNDLE_PATH=/usr/local/bundle \
    BUNDLE_WITHOUT=development:test

RUN --mount=type=cache,target=/var/cache/apt,sharing=locked \
    --mount=type=cache,target=/var/lib/apt/lists,sharing=locked \
    rm -f /etc/apt/apt.conf.d/docker-clean && \
    echo 'Binary::apt::APT::Keep-Downloaded-Packages "true";' > /etc/apt/apt.conf.d/keep-cache && \
    apt-get update -qq && \
    apt-get install --no-install-recommends -y build-essential git pkg-config \
      libyaml-dev libffi-dev libssl-dev

COPY Gemfile Gemfile.lock ./
RUN --mount=type=cache,target=/usr/local/bundle/ruby/3.4.0/cache,sharing=locked \
    bundle install && rm -rf ~/.bundle

# procps is not optional: process-metrics shells out to `ps` for the memory
# gauge, and ruby:slim ships without it, so Telemetry.sample! raised at boot
# and took the process with it.
FROM docker.io/library/ruby:${RUBY_VERSION}-slim
WORKDIR /app

RUN --mount=type=cache,target=/var/cache/apt,sharing=locked \
    --mount=type=cache,target=/var/lib/apt/lists,sharing=locked \
    rm -f /etc/apt/apt.conf.d/docker-clean && \
    apt-get update -qq && \
    apt-get install --no-install-recommends -y libyaml-0-2 procps && \
    groupadd --system --gid 1000 app && \
    useradd app --uid 1000 --gid 1000 --create-home --shell /bin/bash

# Every request runs in a fiber under the async backend, and a fiber's VM stack
# is far smaller than a thread's. One Sinatra app per route file, chained with
# `use`, puts the whole middleware stack on that fiber -- deep enough that the
# root route overflows it and Sinatra then recurses in its own error handler,
# so the symptom is SystemStackError rather than anything naming the stack.
ENV RUBY_FIBER_VM_STACK_SIZE=8388608 \
    RUBY_FIBER_MACHINE_STACK_SIZE=16777216 \
    RUBY_THREAD_VM_STACK_SIZE=8388608

ENV RACK_ENV=production \
    HOST=0.0.0.0 \
    PORT=9008 \
    BUNDLE_DEPLOYMENT=1 \
    BUNDLE_PATH=/usr/local/bundle \
    BUNDLE_WITHOUT=development:test

COPY --from=gems "${BUNDLE_PATH}" "${BUNDLE_PATH}"
COPY --chown=app:app . .
COPY --from=jsbuild --chown=app:app /app/public/_apps ./public/_apps

USER 1000:1000
EXPOSE 9008
CMD ["bundle", "exec", "ruby", "server.rb"]
