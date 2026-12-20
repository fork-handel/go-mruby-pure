# frozen_string_literal: true

require "uri"

module Opencloud
  class FramePolicy
    ENV_ANCESTORS = "opencloud.frame_ancestors"

    module Helpers
      def opencloud_frame_ancestors = env[ENV_ANCESTORS].to_s
    end

    def initialize(app)
      @app = app
    end

    def call(env)
      embedders = embedder(env)
      env[ENV_ANCESTORS] = embedders.join(" ")

      status, headers, body = @app.call(env)

      headers.delete_if { |name, _| name.downcase == "x-frame-options" }
      headers["content-security-policy"] =
        "frame-ancestors 'self' #{embedders.join(" ")}".strip

      [status, headers, body]
    end

    private

    def embedder(env)
      uri = URI.parse(env["HTTP_REFERER"].to_s)

      if uri.scheme && uri.host && uri.host.match?(/\A[a-zA-Z0-9.\-]+\z/)
        port = (uri.port && uri.port != uri.default_port) ? ":#{uri.port}" : ""
        ["#{uri.scheme}://#{uri.host}#{port}"]
      else
        []
      end
    rescue URI::InvalidURIError
      []
    end
  end
end
