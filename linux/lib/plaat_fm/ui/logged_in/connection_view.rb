# frozen_string_literal: true

require "uri"
require_relative "../../../http"

module PlaatFm
  module Ui
    module LoggedIn
      class ConnectionView < Adwaita::Bin
        attr_reader :web_view

        def initialize(server_url:, username:, token:, web_auth: nil, account_id: nil, credentials_provider: nil, model_consumer: nil)
          @server_url = server_url.to_s
          @username = username.to_s
          @token = token.to_s
          @web_auth = web_auth
          @account_id = account_id.to_s
          @credentials_provider = credentials_provider
          @model_consumer = model_consumer

          super()
          self.child = stack
          check_connection
        end

        private

          def stack = @stack ||= Gtk::Stack.new.tap do |stack|
            stack.add_named(checking_page, "checking")
            stack.add_named(web_page,      "ready")
            stack.add_named(error_page,    "error")
            stack.visible_child_name = "checking"
          end

          def checking_page = @checking_page ||= Adwaita::StatusPage.new.tap do |page|
            page.icon_name = "network-transmit-receive-symbolic"
            page.title = _("Connecting")
            page.description = _("Checking the server connection…")
            page.child = Adwaita::Spinner.new.tap do |spinner|
              spinner.halign = :center
              spinner.valign = :center
              spinner.width_request = 32
              spinner.height_request = 32
            end
          end

          def web_page   = @web_page   ||= Gtk::Box.new(:vertical, 0)
          def error_page = @error_page ||= Adwaita::StatusPage.new.tap do |page|
            page.icon_name = "network-error-symbolic"
            page.title = _("Could Not Connect")
            page.description = _("Check the address, or that the server is up.")

            button = Gtk::Button.new(label: _("Reconnect")).tap do |reconnect|
              reconnect.add_css_class("suggested-action")
              reconnect.add_css_class("pill")
              reconnect.halign = :center
              reconnect.signal_connect("clicked") { check_connection }
            end

            page.child = button
          end

          def ensure_web_view
            if @web_view
              @web_view
            else
              @web_view = PlaatFm::Ui::LoggedIn::WebView.new(
                server_url: @server_url,
                username: @username,
                token: @token,
                web_auth: @web_auth,
                account_id: @account_id
              ).tap do |web_view|
                web_view.on_credentials_requested = @credentials_provider
                web_view.on_model = lambda do |channel, model|
                  @model_consumer&.call(web_view, channel, model)
                end
              end
              web_page.append(@web_view)
              @web_view
            end
          end

          def check_connection
            stack.visible_child_name = "checking"
            server_url = @server_url

            Thread.new do
              reachable = server_reachable?(server_url)
              GLib::Idle.add do
                if reachable
                  ensure_web_view
                  if @web_view.realized?
                    @web_view.reload
                  end
                  stack.visible_child_name = "ready"
                else
                  error_page.description = _("Could not connect to %{server}. Check the address, or that the server is up.") % { server: server_url }
                  stack.visible_child_name = "error"
                end
                false
              end
            end
          end

          def server_reachable?(server_url)
            uri = URI.parse(server_url.to_s)
            if uri.host.to_s.empty?
              false
            else
              HTTP.new.get(server_url.to_s)
              true
            end
          rescue HTTP::CertificateError
            true
          rescue StandardError
            false
          end
      end
    end
  end
end
