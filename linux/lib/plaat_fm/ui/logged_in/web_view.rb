#!/usr/bin/env ruby
#
# web_view.rb
# Copyright (C) 2026 nathan <nathan@elitedesk>
#
# Distributed under terms of the MIT license.
#
require "json"
require "uri"
require "webkit-gtk"

require_relative "../../../java_script_core"

module PlaatFm
  module Ui
    module LoggedIn
      class WebView < WebKitGtk::WebView
        START_PAGE = "about:blank"

        MODELS = {
          "plaatSidebarHeader" => :sidebar_header,
          "plaatContentHeader" => :content_header,
          "plaatSidebar"       => :sidebar,
          "plaatDetails"       => :details,
          "plaatAppView"       => :app_view,
          "plaatShell"         => :shell
        }.freeze

        BRIDGES = {
          sidebar_header: "__plaatSidebarHeader",
          content_header: "__plaatContentHeader",
          sidebar:        "__plaatSidebar",
          details:        "__plaatDetails",
          app_view:       "__plaatAppView"
        }.freeze

        SIDEBAR_HEADER_IDS = %w[search:toggle details feedback preferences logout login].freeze

        attr_accessor :on_server_unreachable, :on_credentials_requested, :on_model

        def initialize(server_url: nil, username: nil, token: nil, web_auth: nil, account_id: nil)
          @server_url = server_url.to_s
          @username = username.to_s
          @token = token.to_s
          @web_auth = web_auth
          @account_id = account_id.to_s
          @auth_configured = false
          @web_auth_script = nil

          super()

          self.settings = settings
          self.hexpand = true
          self.vexpand = true

          set_background_color(Gdk::RGBA.new(0, 0, 0, 0))
          setup_authentication
          apply_cors_allowlist
          apply_text_scaling
          watch_text_scaling

          # rubocop:disable Nathank/CommentStructure
          #signal_connect("notify::estimated-load-progress") do
          #  on_progress_update
          #end

          #signal_connect("notify::title")  do
          #  on_web_view_title_changed
          #end

          #signal_connect("load-changed") do |_web_view, load_event|
          #  on_load_changed(load_event)
          #end

          #signal_connect("enter-fullscreen") do
          #  on_entering_fullscreen
          #  false
          #end

          #signal_connect("leave-fullscreen") do
          #  on_leaving_fullscreen
          #  false
          #end

          #signal_connect("notify::status-message") do
          #  on_status_message_notify
          #end

          #signal_connect("create") do |_web_view, action|
          #  external(action.request.uri) and nil
          #end

          #signal_connect("decide-policy") do |_web_view, decision, type|
          #  decide(decision, type)
          #end

          #signal_connect("permission-request") do |_web_view, request|
          #  permit(request)
          #end

          #signal_connect("load-changed") do
          #  sync_navigation
          #end

          #signal_connect("web-process-terminated") do |_web_view, reason|
          #  terminated(reason)
          #end

          #signal_connect("notify::is-web-process-responsive") do |web_view|
          #  responsiveness(web_view.get_property("is-web-process-responsive")
          #end
          # rubocop:enable Nathank/CommentStructure

          manager.register_script_message_handler("plaatAuth",          nil)
          manager.register_script_message_handler("plaatSidebarHeader", nil)
          manager.register_script_message_handler("plaatContentHeader", nil)
          manager.register_script_message_handler("plaatSidebar",       nil)
          manager.register_script_message_handler("plaatDetails",       nil)
          manager.register_script_message_handler("plaatAppView",       nil)
          manager.register_script_message_handler("plaatShell",         nil)
          manager.register_script_message_handler("plaatSession",       nil)
          manager.register_script_message_handler("plaatConsole",       nil)

          manager.signal_connect("script-message-received::plaatAuth") do |_manager, value|
            handle_embed_auth_message(value.to_s)
          end

          MODELS.each do |channel, name|
            manager.signal_connect("script-message-received::#{channel}") do |_manager, value|
              handle_model(name, value.to_s)
            end
          end

          if @server_url.to_s.strip.empty?
            load_uri(START_PAGE)
          else
            load_uri("#{PlaatFm::Ui::Application::SCHEME}://#{URI.parse(@server_url).host}/")
          end
        end

        def configure_session(server_url:, username:, token:, web_auth: nil, account_id: nil)
          @server_url = server_url.to_s
          @username = username.to_s
          @token = token.to_s
          @web_auth = web_auth
          @account_id = account_id.to_s
          apply_cors_allowlist
          trust_server_certificate

          if @server_url.to_s.strip.empty?
            load_uri(START_PAGE)
          else
            load_uri("#{PlaatFm::Ui::Application::SCHEME}://#{URI.parse(@server_url).host}/")
          end
        end

        def invoke(id, value = nil)
          dispatch(BRIDGES.fetch(bridge_for(id)), id, value)
        end

        def dispatch(handler, id, value = nil)
          run("window.#{handler} && window.#{handler}.invoke(#{JSON.generate(id.to_s)}, #{JSON.generate(value)})")
        end

        private

          def bridge_for(id)
            case id.to_s
            when /\A(view|action|menu):/        then :app_view
            when /\A(app|notif):/               then :sidebar_header
            when /\A(item:|account\z)/          then :sidebar
            when /\Apanel:/                     then :details
            else
              if SIDEBAR_HEADER_IDS.include?(id.to_s)
                :sidebar_header
              else
                :content_header
              end
            end
          end

          def run(script)
            evaluate_javascript(script, -1, nil, nil, nil)
          rescue StandardError => e
            Log.warning("Failed to run page script: #{e.class}: #{e.message}")
          end

          def handle_model(channel, raw)
            on_model&.call(channel, JSON.parse(raw.to_s))
          rescue StandardError => e
            Log.warning("Rejected the #{channel} model: #{e.class}: #{e.message}")
          end

          def apply_cors_allowlist
            uri = URI.parse(@server_url.to_s)

            unless uri.scheme.to_s.empty? || uri.host.to_s.empty?
              set_cors_allowlist(["#{uri.scheme}://#{uri.host}/*"])
            end
          rescue StandardError => e
            Log.warning("Failed to apply CORS allowlist: #{e.class}: #{e.message}")
          end

          def handle_embed_auth_message(raw)
            message = JSON.parse(raw.to_s)
            name = message["name"].to_s
            if name == "opencloud-embed:request-token" || message["type"].to_s == "opencloud-embed:request-token"
              push_credentials_now
            end
          rescue StandardError => e
            Log.warning("Failed to handle embed auth message: #{e.class}: #{e.message}")
          end

          def push_credentials_now
            if on_credentials_requested
              on_credentials_requested.call { |credentials| push_embed_auth_token(credentials) }
            else
              push_embed_auth_token({ "access_token" => @token.to_s, "token_type" => "Bearer", "expires_in" => nil })
            end
          end

          def push_embed_auth_token(credentials)
            creds = {}
            if credentials.is_a?(Hash)
              creds = credentials
            end
            token = creds["access_token"].to_s
            unless token.empty?
              expires_in = creds["expires_in"] || creds["expires_at"]
              if expires_in.is_a?(Numeric) && expires_in > 1_000_000_000_000
                expires_in = ((expires_in - (Time.now.to_f * 1000)) / 1000.0).to_i
              elsif expires_in.is_a?(Numeric) && expires_in > 1_000_000_000
                expires_in = (expires_in - Time.now.to_i).to_i
              end
              payload = {
                name: "opencloud-embed:update-token",
                data: {
                  access_token: token,
                  server_url: @server_url,
                  session_id: creds["session_id"],
                  expires_in: expires_in
                }.compact
              }
              run("window.postMessage(#{JSON.generate(payload)}, '*');")
            end
          rescue StandardError => e
            Log.warning("Failed to push embed auth token: #{e.class}: #{e.message}")
          end

          def setup_authentication
            if @auth_configured
              nil
            else
              @auth_configured = true
              signal_connect("authenticate") do |_web_view, request|
                handle_authenticate(request)
              end
              signal_connect("load-failed-with-tls-errors") do |_web_view, failing_uri, certificate, errors|
                handle_tls_error(failing_uri, certificate, errors)
              end

              certificates = Gio::Application.default&.certificate_manager
              if certificates
                certificates.signal_connect("trusted") do |_manager, host|
                  if host.to_s == host_for_uri(@server_url)
                    allow_trusted_certificate_for_server

                    failing = @pending_tls
                    @pending_tls = nil
                    if failing
                      reload_uri(failing[:uri])
                    else
                      reload_later
                    end
                  end
                end

                certificates.signal_connect("rejected") do |_manager, host|
                  if host.to_s == host_for_uri(@server_url)
                    @pending_tls = nil
                    on_server_unreachable&.call("tls-rejected")
                  end
                end
              end

              trust_server_certificate
            end
          end

          def handle_authenticate(request)
            if @username.empty? || @token.empty?
              false
            elsif request.scheme != WebKitGtk::AuthenticationScheme::HTTP_BASIC
              false
            else
              host = request.host.to_s

              if host_allowed?(host)
                if request.is_retry
                  Log.warning("WebView authentication retry for #{host}")
                end

                request.authenticate(
                  WebKitGtk::Credential.new(@username, @token, WebKitGtk::CredentialPersistence::FOR_SESSION)
                )
                true
              else
                Log.warning("WebView authentication rejected for host #{host}")
                false
              end
            end
          rescue StandardError => e
            Log.warning("WebView authentication failed: #{e.class}: #{e.message}")
            false
          end

          def allow_certificate(certificate, host)
            unless host.to_s.empty?
              WebKitGtk::NetworkSession.default.allow_tls_certificate_for_host(certificate, host.to_s)
            end
          rescue StandardError => e
            Log.warning("Failed to allow certificate for #{host}: #{e.class}: #{e.message}")
          end

          def allow_trusted_certificate_for_server
            certificates = Gio::Application.default&.certificate_manager
            host = host_for_uri(@server_url)
            certificate = nil

            unless certificates.nil? || host.empty?
              certificate = certificates.certificate_for(@server_url)
              if certificate
                allow_certificate(certificate, host)
              end
            end

            !certificate.nil?
          rescue StandardError => e
            Log.warning("Failed to allow trusted certificate for #{@server_url}: #{e.class}: #{e.message}")
            false
          end

          def trust_server_certificate
            certificates = Gio::Application.default&.certificate_manager
            host = host_for_uri(@server_url)

            if allow_trusted_certificate_for_server || certificates.nil? || host.empty?
              nil
            else
              Thread.new do
                certificate, errors = certificates.peer_certificate(@server_url)

                # The keyring check runs on the main loop: a thread exception would die silently and WebKit would keep its bare TLS error page.
                GLib::Idle.add do
                  begin
                    if certificate && !certificates.trusted?(certificate, @server_url)
                      certificates.signal_emit("untrusted", host, certificate, errors)
                    end
                  rescue StandardError => e
                    Log.warning("Failed to trust the certificate of #{@server_url}: #{e.class}: #{e.message}")
                  end
                  false
                end
              end
            end
          rescue StandardError => e
            Log.warning("Failed to trust the certificate of #{@server_url}: #{e.class}: #{e.message}")
          end

          def handle_tls_error(failing_uri, certificate, errors)
            certificates = Gio::Application.default.certificate_manager
            host = host_for_uri(failing_uri)

            # Nothing here needs the network, so stay on the main loop: a thread that dies would leave WebKit with no answer.
            GLib::Idle.add do
              begin
                if certificates.trusted?(certificate, failing_uri)
                  allow_certificate(certificate, host)
                  reload_uri(failing_uri)
                else
                  @pending_tls = { host: host, certificate: certificate, uri: failing_uri }
                  certificates.signal_emit("untrusted", host, certificate, errors.to_i)
                end
              rescue StandardError => e
                Log.warning("Failed to handle TLS error for #{failing_uri}: #{e.class}: #{e.message}")
              end
              false
            end

            true
          rescue StandardError => e
            Log.warning("Failed to handle TLS error for #{failing_uri}: #{e.class}: #{e.message}")
            false
          end

          def parent_window
            toplevel = root

            if toplevel.is_a?(Gtk::Window)
              toplevel
            end
          rescue StandardError
            nil
          end

          def host_for_uri(uri)
            URI.parse(uri.to_s).host.to_s
          rescue StandardError
            ""
          end

          def reload_uri(uri)
            GLib::Idle.add do
              load_uri(uri.to_s)
              false
            end
          end

          def reload_later
            GLib::Idle.add do
              reload
              false
            end
          end

          def host_allowed?(host)
            if host.empty? || @server_url.empty?
              true
            else
              server_host = URI.parse(@server_url).host.to_s
              if server_host.empty?
                true
              else
                normalized_host(host) == normalized_host(server_host)
              end
            end
          rescue StandardError
            true
          end

          def normalized_host(host)
            value = host.to_s.downcase
            if value == "localhost"
              "127.0.0.1"
            else
              value
            end
          end

          def apply_text_scaling
            Gio::Application.default&.config&.gnome_interface.then do |gnome_interface|
              if gnome_interface
                factor = gnome_interface.get_double("text-scaling-factor")
                if factor.positive?
                  self.zoom_level = (1.0 / factor)
                end
              end
            end
          rescue StandardError => e
            Log.warning("Failed to apply text scaling: #{e.class}: #{e.message}")
          end

          def watch_text_scaling
            Gio::Application.default&.config&.gnome_interface.then do |gnome_interface|
              if gnome_interface
                gnome_interface.signal_connect("changed::text-scaling-factor") do
                  apply_text_scaling
                end
              end
            end
          rescue StandardError => e
            Log.warning("Failed to watch text scaling: #{e.class}: #{e.message}")
          end

          def manager = user_content_manager

          def teardown = stop_loading

          def settings = @settings ||= WebKitGtk::Settings.new.tap do |conf|
            conf.enable_media_stream = true
            conf.enable_webrtc = true
            conf.enable_media = true
            conf.enable_smooth_scrolling = false
            # rubocop:disable Nathank/CommentStructure
            #conf.default_font_family = @app.ui_font.family
            #conf.sans_serif_font_family = @app.ui_font.family
            # rubocop:enable Nathank/CommentStructure
            conf.enable_developer_extras = true
            conf.enable_write_console_messages_to_stdout = true
          end

          def on_web_view_title_changed
            @title = web_view.title
          end

          def on_load_changed(load_event)
            case load_event
            when WebKitGtk::LoadEvent::COMMITTED
            when WebKitGtk::LoadEvent::FINISHED
              @first_load_finished = true
              if web_view.title.nil? || web_view.title.empty?
                # @title = nil # basically, ephy_embed_set_title()
              end
            when WebKitGtk::LoadEvent::STARTED
              if @first_load_finished
                # @typed_input = nil
              end
            end
          end

          def on_entering_fullscreen
          end

          def on_leaving_fullscreen
          end

          def on_status_message_notify
          end
      end
    end
  end
end
