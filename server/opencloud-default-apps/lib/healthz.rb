# frozen_string_literal: true

require "json"

# The container's healthcheck, which answers ahead of the token middleware: /_apps/<app>/healthz.
class Healthz
  PATH = %r{\A/_apps/[^/]+/healthz\z}

  def initialize(app)
    @app = app
  end

  def call(env)
    if env["REQUEST_METHOD"] == "GET" && PATH.match?(env["PATH_INFO"].to_s)
      [200, {"content-type" => "application/json", "cache-control" => "no-store"},
       [JSON.generate(status: "ok")]]
    else
      @app.call(env)
    end
  end
end
