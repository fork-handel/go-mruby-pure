# frozen_string_literal: true

require_relative "config/boot"

HOST = ENV.fetch("HOST", "127.0.0.1")
PORT = Integer(ENV.fetch("PORT", "9008"))

OPENCLOUD      = ENV.fetch("OPENCLOUD_URL", "https://cloud.kremlin.email")

Telemetry.setup

%w[INT TERM].each{|signal| Signal.trap(signal){exit}}

Server
  .use(
    Rack::Static, urls: [
      "/_apps/calendar/vite",
      "/_apps/contacts/vite",
      "/_apps/mail/vite",
      "/_apps/matrix/vite",
      "/_apps/operaton/vite",
      "/_apps/tasks/vite"
    ],
    root: File.expand_path("public", __dir__)
  )
  .use(Healthz)
  .use(Opencloud::FramePolicy)
  .use(Opencloud::AppToken::Middleware)
  .use(Opencloud::ApiProxy, prefix: "/_apps", upstream: "#{OPENCLOUD}/_proxy")
  .use(Ratalada::Contrib::Inertia::JsonParamsMiddleware)
  .use(Ratalada::Contrib::Inertia::Middleware)
  .use(Opencloud::TokenCsrf, Ratalada::Contrib::Inertia::CSRFMiddleware)
  .run(host: HOST, port: PORT) do

    mount_files(self,
      Ratalada::Contrib::Router::FileBased.build_map("app/(calendar)", **route_spelling)
        .transform_keys{|route| "/_apps/calendar#{route}"})

    mount_files(self,
      Ratalada::Contrib::Router::FileBased.build_map("app/(contacts)", **route_spelling)
        .transform_keys{|route| "/_apps/contacts#{route}"})

    mount_files(self,
      Ratalada::Contrib::Router::FileBased.build_map("app/(mail)", **route_spelling)
        .transform_keys{|route| "/_apps/mail#{route}"})

    mount_files(self,
      Ratalada::Contrib::Router::FileBased.build_map("app/(matrix)", **route_spelling)
        .transform_keys{|route| "/_apps/matrix#{route}"})

    mount_files(self,
      Ratalada::Contrib::Router::FileBased.build_map("app/(operaton)", **route_spelling)
        .transform_keys{|route| "/_apps/operaton#{route}"})

    mount_files(self,
      Ratalada::Contrib::Router::FileBased.build_map("app/(tasks)", **route_spelling)
        .transform_keys{|route| "/_apps/tasks#{route}"})
  end
