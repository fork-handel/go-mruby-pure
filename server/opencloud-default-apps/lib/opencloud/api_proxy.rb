# frozen_string_literal: true

require "async/http/internet"
require "console"
require "json"

require_relative "app_token"

module Opencloud
  # An app's own api, proxied to opencloud-api-next with the token the request was opened with.
  # One middleware for every app, because one Sinatra app serves them all: /_apps/<app>/api/rooms
  # is /_proxy/<app>/rooms upstream, and /_apps/<app>/me is /_proxy/<app>/me.
  #
  #   Server.use(Opencloud::ApiProxy, prefix: "/_apps", upstream: "#{OPENCLOUD}/_proxy")
  class ApiProxy
    # One hash, not keywords: Server.use collects its extra arguments with *args and hands them back positionally.
    def initialize(app, options)
      @app = app
      @pattern = %r{\A#{Regexp.escape(options.fetch(:prefix))}/(?<app>[^/]+)(?<rest>/me|/api(?:/.*)?)\z}
      @upstream = options.fetch(:upstream)
      @internet = Async::HTTP::Internet.new
    end

    def call(env)
      matched = @pattern.match(env["PATH_INFO"].to_s)
      if matched
        forward(env, "#{@upstream}/#{matched[:app]}#{matched[:rest].delete_prefix("/api")}")
      else
        @app.call(env)
      end
    end

    private

    def forward(env, target)
      query = env["QUERY_STRING"].to_s
      url = query.empty? ? target : "#{target}?#{query}"
      token = env[AppToken::ENV_KEY].to_s
      Console.info(self, "proxying", url: url, token: token.length)

      body = env["rack.input"]&.read
      response = @internet.call(env["REQUEST_METHOD"], url,
        {"authorization" => "Bearer #{token}", "accept" => "application/json"},
        body.to_s.empty? ? nil : body)

      Console.info(self, "upstream answered", status: response.status)
      [response.status,
       {"content-type" => response.headers["content-type"] || "application/json",
        "cache-control" => "no-store"},
       [response.read.to_s]]
    ensure
      response&.close
    end
  end
end
