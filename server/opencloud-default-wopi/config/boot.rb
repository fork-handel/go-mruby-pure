# frozen_string_literal: true

# Before anything that defines a traced class. The prepend stands in for the TRACES_BACKEND var the gem would otherwise read.
require_relative "../lib/traces/backend/open_telemetry"
require "traces"

Traces.singleton_class.prepend(Traces::Backend::Interface)

require "json"
require "rack/static"
require "ratalada/async"
require "ratalada/contrib/router/file_based/sinatra_adapter"
require "ratalada/contrib/inertia"
require "ratalada/contrib/vite"

# After ratalada/async, so the classes these wrap are loaded: inbound spans off Async::HTTP::Server, outbound off the client the routes call upstream with.
require_relative "../lib/traces/async/http/client"
require_relative "../lib/traces/async/http/server"

require_relative "telemetry"

# Where this client is mounted. It is three things at once and they have to agree: the prefix every route is mounted under, the prefix on every url in the discovery document, and the prefix the deployment's proxy routes on.
MOUNT = ENV.fetch("MODELER_MOUNT", "/_modeler")

require_relative "../lib/healthz"
require_relative "../lib/opencloud/frame_policy"
require_relative "../lib/wopi/app/discovery_builder"
require_relative "../lib/wopi/app/sessions"
require_relative "../lib/wopi/app/key"
