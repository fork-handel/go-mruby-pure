# frozen_string_literal: true

require_relative "config/boot"

HOST = ENV.fetch("HOST", "127.0.0.1")
PORT = Integer(ENV.fetch("PORT", "9009"))

Telemetry.setup

%w[INT TERM].each{|signal| Signal.trap(signal){exit}}

# No token middleware, unlike the /_apps containers. A WOPI client's credential is the access
# token the host POSTs to an action URL, which Wopi::App::Sessions verifies by using it -- and
# the discovery document has to answer unauthenticated, because the app provider fetches it
# before any user is involved.
#
# No CSRF guard either, for the same reason the /_apps containers skip it once a token has
# authenticated: the only unsafe request a stranger could forge here needs a session id they do
# not have, and the guard's cookie cannot cross into a frame another site embedded anyway.
Server
  .use(Rack::Static, urls: ["#{MOUNT}/vite", "#{MOUNT}/icons"],
    root: File.expand_path("public", __dir__))
  .use(Healthz)
  .use(Opencloud::FramePolicy)
  .use(Ratalada::Contrib::Inertia::JsonParamsMiddleware)
  .use(Ratalada::Contrib::Inertia::Middleware)
  .run(host: HOST, port: PORT) do

    mount_files(self,
      Ratalada::Contrib::Router::FileBased.build_map("app/(wopi)", **route_spelling)
        .transform_keys{|route| "#{MOUNT}#{route}"})
  end
