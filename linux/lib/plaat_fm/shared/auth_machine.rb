#!/usr/bin/env ruby
#
# auth_machine.rb
# Copyright (C) 2026 nathan <nathan@elitedesk>
#
# Distributed under terms of the MIT license.
#

require "base64"
require "erb"
require "json"
require "uri"

require "glib2"
require "gio2"
require "gtk4"
require "soup3"
require "librest"

require_relative "g_signal"
require_relative "g_state_machine"
require_relative "../../../core_ext/kernel"

module PlaatFm
  module Shared
    class AuthMachine < GLib::Object
      extend GSignal
      include GStateMachine

      define_method("signal_do_state-changed") { |_new_state, _old_state, _event| }

      # server/docker/idp.yaml registers the desktop client as `desktop` (the old linux compose used `OpenCloudDesktop`).
      CLIENT_ID = ENV.fetch("OPEN_CLOUD_CLIENT_ID", "desktop").freeze
      SCOPE = "openid profile email offline_access".freeze

      LOGO_PATH = File.expand_path("../../../data/plaatfm-logo.png", __dir__).freeze
      TEMPLATE_PATH = File.expand_path("oauth_loopback_callback.html.erb", __dir__).freeze
      BACKGROUND_COLOR = "#1e1e20".freeze

      attr_reader :server_url, :auth_url, :error_message, :access_token, :refresh_token, :app_token, :username
      attr_accessor :parent_window

      def initialize(certificates:)
        super()

        @certificates = certificates
        init_state_machine("idle")

        self.when(:start,         { "idle" => "discovering", "error" => "discovering", "authenticated" => "discovering" })
        self.when(:await_browser, { "discovering"      => "awaiting_browser" })
        self.when(:receive_code,  { "awaiting_browser" => "completing" })
        self.when(:authenticate,  { "completing"       => "authenticated" })
        self.when(:fail,          { "discovering" => "error", "awaiting_browser" => "error", "completing" => "error" })
        self.when(:cancel,        { "discovering" => "idle", "awaiting_browser" => "idle", "completing" => "idle",
                                    "error" => "idle", "authenticated" => "idle" })

        # An unknown certificate puts the question to the person, so the flow waits for their answer rather than failing in front of them.
        @certificates.signal_connect("trusted") do |_manager, host|
          if state == "discovering" && host == URI.parse(@server_url.to_s).host.to_s
            discover
          end
        end

        @certificates.signal_connect("rejected") do |_manager, host|
          if state == "discovering" && host == URI.parse(@server_url.to_s).host.to_s
            fail_with(_("The server's certificate was not accepted"))
          end
        end

        on("discovering")      { discover }
        on("awaiting_browser") { Gtk::UriLauncher.new(@auth_url).launch(@parent_window, @cancellable) { } }
        on("completing")       { |_event, code| exchange(code) }
      end

      def start(raw_url)
        url = raw_url.to_s.strip
        uri = URI.parse(url) rescue nil

        if uri&.scheme.nil?
          uri = URI.parse("https://#{url}") rescue nil
        end

        if %w[http https].include?(uri&.scheme) && !uri.host.to_s.empty?
          if uri.host.casecmp?("localhost")
            uri.host = "127.0.0.1"
          end
          @server_url = uri.to_s.sub(%r{/+\z}, "")
          @error_message = nil
          @cancellable = Gio::Cancellable.new

          trigger(:start)
        else
          fail_with(_("Enter a valid server URL (https://...)"))
        end
      end

      def cancel
        @cancellable&.cancel
        stop_listening
        @auth_url = nil

        trigger(:cancel)
      end

      def retry = start(@server_url.to_s)

      private

        def discover
          if @certificates.ensure(@server_url)
            @auth_url = nil
            redirect_uri = listen_for_callback.redirect_uri

            discovery = Rest::Proxy.new("#{@server_url}/", false).tap do |discovery|
              discovery.ssl_strict = true
              discovery.set_ssl_ca_file(@certificates.ca_file)
            end

            request(discovery, ".well-known/openid-configuration") do |config|
              @pkce = Rest::PkceCodeChallenge.new
              @proxy = Rest::OAuth2Proxy.new(
                config["authorization_endpoint"].to_s,
                config["token_endpoint"].to_s,
                redirect_uri,
                CLIENT_ID,
                "",
                "#{@server_url}/"
              ).tap do |proxy|
                proxy.ssl_strict = true
                proxy.set_ssl_ca_file(@certificates.ca_file)
              end

              @auth_url, @expected_state = @proxy.build_authorization_url(@pkce.challenge, SCOPE)
              trigger(:await_browser)
            end
          end
        end

        def exchange(code)
          @proxy.fetch_access_token_async(code, @pkce.verifier, @cancellable) do |_source, result|
            @proxy.fetch_access_token_finish(result)
            @access_token = @proxy.access_token.to_s
            @refresh_token = @proxy.refresh_token.to_s

            request(@proxy, "konnect/v1/userinfo") do |user|
              @username = (user["preferred_username"] || user["email"] || user["sub"]).to_s

              request(@proxy, "auth-app/tokens?expiry=720h", method: "POST") do |app|
                @app_token = (app["token"] || app["app_password"] || app["password"]).to_s
                stop_listening
                @auth_url = nil

                trigger(:authenticate)
              end
            end
          rescue StandardError => e
            fail_with(e.message)
          end
        end

        def request(proxy, function, method: "GET")
          call = proxy.new_call.tap do |call|
            call.method = method
            call.function = function
          end

          call.invoke_async(@cancellable) do |_source, result|
            call.invoke_finish(result)
            yield(JSON.parse(call.payload.to_s))
          rescue StandardError => e
            fail_with(e.message)
          end
        rescue StandardError => e
          fail_with(e.message)
        end

        def listen_for_callback
          stop_listening

          @loopback = LoopbackServer.new
          @loopback.receive do |query|
            problem = problem_with(query)

            GLib::Idle.add do
              if problem
                fail_with(problem)
              else
                trigger(:receive_code, query["code"].to_s)
              end
              false
            end

            if problem
              [400, page(problem)]
            else
              [200, page(problem)]
            end
          end

          @loopback
        end

        def stop_listening
          @loopback&.disconnect
          @loopback = nil
        end

        def problem_with(query)
          if !query["error"].to_s.empty?
            _("The server refused the request: %{reason}") % { reason: query["error"] }
          elsif query["state"].to_s != @expected_state.to_s
            _("The sign-in could not be verified, so it was stopped")
          elsif query["code"].to_s.empty?
            _("The server did not send an authorization code")
          end
        end

        def page(problem)
          if problem
            heading = _("Could not sign in")
          else
            heading = _("Signed in")
          end

          template.result_with_hash(
            background_color: BACKGROUND_COLOR,
            title: heading,
            heading: heading,
            message: problem || _("You can return to plaat.fm."),
            logo_data_uri: logo_data_uri
          )
        end

        def template = @template ||= ERB.new(File.read(TEMPLATE_PATH), trim_mode: "-")

        def logo_data_uri
          if File.file?(LOGO_PATH)
            @logo_data_uri ||= "data:image/png;base64,#{Base64.strict_encode64(File.binread(LOGO_PATH))}"
          end
        end

        def fail_with(message)
          stop_listening

          @error_message = message.to_s
          Log.warning("Sign-in failed: #{@error_message}")
          trigger(:fail)

          false
        end
    end
  end
end
