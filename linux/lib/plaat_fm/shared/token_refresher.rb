#!/usr/bin/env ruby
#
# token_refresher.rb
# Copyright (C) 2026 nathan <nathan@elitedesk>
#
# Distributed under terms of the MIT license.
#

require "json"
require "librest"

require_relative "../shared"
require_relative "log"

module PlaatFm
  module Shared
    class TokenRefresher
      REDIRECT_URI = "http://127.0.0.1".freeze

      def initialize(certificates:, client_id: PlaatFm::Shared::AuthMachine::CLIENT_ID)
        @certificates = certificates
        @client_id = client_id
        @configs = {}
        @pending = []
      end

      def refresh(server_url:, refresh_token:, &deliver)
        server = server_url.to_s.sub(%r{/+\z}, "")

        if server.empty? || refresh_token.to_s.empty?
          deliver.call(nil)
        else
          discover(server) do |config|
            if config.nil?
              deliver.call(nil)
            else
              exchange(server, config, refresh_token.to_s, &deliver)
            end
          end
        end
      rescue StandardError, GLib::Error => e
        Log.warning("Failed to refresh the token for #{server_url}: #{e.class}: #{e.message}")
        deliver.call(nil)
      end

      private

        def discover(server, &ready)
          cached = @configs[server]

          if cached
            ready.call(cached)
          else
            proxy = Rest::Proxy.new("#{server}/", false).tap do |discovery|
              discovery.ssl_strict = true
              discovery.set_ssl_ca_file(@certificates.ca_file)
            end

            call = proxy.new_call.tap do |request|
              request.method = "GET"
              request.function = ".well-known/openid-configuration"
            end

            entry = [proxy, call]
            @pending << entry

            call.invoke_async(nil) do |source, result|
              @pending.delete(entry)

              begin
                source.invoke_finish(result)
                @configs[server] = JSON.parse(source.payload.to_s)
                ready.call(@configs[server])
              rescue StandardError, GLib::Error => e
                Log.warning("Failed to read the token endpoint of #{server}: #{e.class}: #{e.message}")
                ready.call(nil)
              end
            end
          end
        end

        def exchange(server, config, refresh_token, &deliver)
          oauth = Rest::OAuth2Proxy.new(
            config["authorization_endpoint"].to_s,
            config["token_endpoint"].to_s,
            REDIRECT_URI,
            @client_id,
            "",
            "#{server}/"
          ).tap do |proxy|
            proxy.ssl_strict = true
            proxy.set_ssl_ca_file(@certificates.ca_file)
            proxy.refresh_token = refresh_token
          end

          entry = [oauth]
          @pending << entry

          oauth.refresh_access_token_async(nil) do |source, result|
            @pending.delete(entry)

            begin
              source.refresh_access_token_finish(result)
              deliver.call(renewal(source))
            rescue StandardError, GLib::Error => e
              Log.warning("The server refused to refresh the token of #{server}: #{e.class}: #{e.message}")
              deliver.call(nil)
            end
          end
        end

        def renewal(source)
          access_token = source.access_token.to_s

          if access_token.empty?
            nil
          else
            {
              "access_token" => access_token,
              "refresh_token" => source.refresh_token.to_s,
              "token_type" => "Bearer"
            }.reject { |_key, value| value.to_s.empty? }
          end
        end
    end
  end
end
