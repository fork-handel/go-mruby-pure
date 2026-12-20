#!/usr/bin/env ruby
#
# view.rb
# Copyright (C) 2026 nathan <nathan@elitedesk>
#
# Distributed under terms of the MIT license.
#

require "uri"

module PlaatFm
  module Ui
    module LoggedOut
      class MainNavigationView < Adwaita::Bin
        extend Forwardable

        def_delegators :navigation_view,
          :add,
          :remove,
          :pop,
          :pop_to_page,
          :pop_to_tag,
          :push,
          :push_by_tag,
          :replace,
          :replace_with_tags,
          :find_page,
          :get_previous_page,
          :visible_page,
          :visible_page_tag

        attr_accessor :server_url, :pending_account
        attr_reader :window

        def initialize(window)
          @window = window
          super()
          self.child = toast_overlay
        end

        def toast_overlay = @toast_overlay ||= Adwaita::ToastOverlay.new.tap do |toast_overlay|
          toast_overlay.child = navigation_view
        end

        def navigation_view = @navigation_view ||= Adwaita::NavigationView.new.tap do |navigation_view|
          navigation_view.add(chooser_page)
        end

        def chooser_page = @chooser_page ||= PlaatFm::Ui::LoggedOut::ChooserPage.new(self)
        def server_page  = @server_page  ||= PlaatFm::Ui::LoggedOut::ServerPage.new(self)
        def auth_page    = @auth_page    ||= PlaatFm::Ui::LoggedOut::AuthPage.new(self)
        def success_page = @success_page ||= PlaatFm::Ui::LoggedOut::SuccessPage.new(self)

        def show_chooser_page
          pop_to_tag("chooser")
        end
        def auth_machine = @auth_machine ||= PlaatFm::Shared::AuthMachine.new(
          certificates: window.application.certificate_manager
        ).tap do |machine|
          machine.parent_window = window

          machine.signal_connect("state-changed") do |source, state, _old, _event|
            case state
            when "awaiting_browser" then auth_page.content.show_waiting
            when "completing"       then auth_page.content.show_completing
            when "error"            then auth_page.content.show_error(source.error_message)
            when "authenticated"
              if source.app_token.to_s.empty?
                token = source.access_token
              else
                token = source.app_token
              end

              window.application.account_manager.remember(
                server_url: source.server_url,
                username: source.username,
                token: token,
                web_auth: {
                  "access_token" => source.access_token,
                  "refresh_token" => source.refresh_token,
                  "token_type" => "Bearer",
                  "server_url" => source.server_url
                }.reject { |_key, value| value.to_s.empty? }
              )

              window.show_logged_in
            end
          end
        end

        def show_toast(message)
          Adwaita::Toast.new(message.to_s).tap do |toast|
            toast.timeout = 5
            toast_overlay.add_toast(toast)
          end
        end
      end
    end
  end
end
