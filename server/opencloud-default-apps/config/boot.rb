# frozen_string_literal: true

# Before anything that defines a traced class. The prepend stands in for the TRACES_BACKEND var the gem would otherwise read.
require_relative "../lib/traces/backend/open_telemetry"
require "traces"

Traces.singleton_class.prepend(Traces::Backend::Interface)

require "active_record"
require "async/vikunja"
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

# Async runs a fiber per request, so the connection pool has to lease per fiber rather than per thread or every request in a worker shares one.
ActiveSupport::IsolatedExecutionState.isolation_level = :fiber

DATABASE_URL  = ENV.fetch("DATABASE_URL", "postgres:///opencloud-tasks?host=/run/postgresql")
DATABASE_POOL = Integer(ENV.fetch("DATABASE_POOL", "8"))

# Keyed by the running environment, not "default_env": establish_connection(:primary) resolves that symbol against RAILS_ENV/RACK_ENV and only falls back to "default_env" when neither is set. The Dockerfile sets RACK_ENV=production, so the container looked for a `production` key and died on AdapterNotSpecified while the same file worked under systemd, which sets neither.
AR_ENV = ENV["RAILS_ENV"] || ENV["RACK_ENV"] || "default_env"

ActiveRecord::Base.configurations = {
  AR_ENV => {
    "primary" => {
      "url" => DATABASE_URL,
      "pool" => DATABASE_POOL,
      "migrations_paths" => "#{__dir__}/migrations"
    }
  }
}
ActiveRecord::Base.establish_connection(:primary)

# Credential's access_token and refresh_token, which Sequel's column_encryption held before: one secret, and no deterministic key because nothing queries by a token. Only where the secret is mounted -- a deployment with no matrix device has nothing encrypted to read, and must still boot.
MATRIX_ENCRYPTION_KEY = ENV["MATRIX_ENCRYPTION_KEY"].to_s

unless MATRIX_ENCRYPTION_KEY.empty?
  ActiveRecord::Encryption.configure(
    primary_key: MATRIX_ENCRYPTION_KEY,
    deterministic_key: nil,
    key_derivation_salt: MATRIX_ENCRYPTION_KEY
  )
end

require_relative "../lib/healthz"
require_relative "../lib/models/matrix/schema"
require_relative "../lib/opencloud/api_proxy"
require_relative "../lib/opencloud/frame_policy"
require_relative "../lib/opencloud/app_token"
require_relative "../lib/opencloud/token_csrf"
