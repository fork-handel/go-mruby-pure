# frozen_string_literal: true

require "json"

# The container's healthcheck, which answers ahead of everything else: <mount>/healthz.
class Healthz
  PATH = %r{/healthz\z}

  # @parameter app [Object] the rack app below this one.
  def initialize(app)
    @app = app
  end

  # @parameter env [Hash] the rack environment.
  # @returns [Array] the rack response.
  def call(env)
    if env["REQUEST_METHOD"] == "GET" && PATH.match?(env["PATH_INFO"].to_s)
      [200, {"content-type" => "application/json", "cache-control" => "no-store"},
       [JSON.generate(status: "ok")]]
    else
      @app.call(env)
    end
  end
end
