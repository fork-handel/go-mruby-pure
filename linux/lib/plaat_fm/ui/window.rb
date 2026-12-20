#!/usr/bin/env ruby
#
# window.rb
# Copyright (C) 2026 nathan <nathan@elitedesk>
#
# Distributed under terms of the MIT license.
#

module PlaatFm
  module Ui
    class Window < Adwaita::ApplicationWindow

      class ProgressIndicator < GLib::Object
        extend PlaatFm::Shared::GAccessor

        g_accessor :popover_position, type: :int, default: 2, min: 0, max: 4

        def initialize
          super()
        end
      end

      module Breakpoints
        class SmallScreen < Adwaita::Breakpoint
          def initialize(window)
            super(Adwaita::BreakpointCondition.parse("max-width: 682sp"))
            @window = window

            add_setter(@window.split_view,         "collapsed",             true)
            add_setter(@window.split_view,         "enable-show-gesture",   true)
            add_setter(@window.split_view,         "enable-hide-gesture",   true)
            add_setter(@window.split_view,         "sidebar-width-unit",    0)
            add_setter(@window.details_split_view, "collapsed",             true)
            add_setter(@window.details_split_view, "enable-show-gesture",   true)
            add_setter(@window.details_split_view, "enable-hide-gesture",   true)
            add_setter(@window.details_split_view, "sidebar-width-unit",    0)
            add_setter(@window.toolbar,            "show-sidebar-button",   true)
            add_setter(@window.toolbar,            "show-view-controls",    false)
            add_setter(@window.toolbar,            "show-history-controls", false)
            add_setter(@window.action_bar,         "revealed",              true)
            add_setter(@window.progress_indicator, "popover-position",      2)
            add_setter(@window.tab_bar,            "visible",               false)
          end
        end
      end

      module Actions
        class LogOut < Gio::SimpleAction
          def initialize(window)
            super("log-out")
            @window = window
          end

          def on_activate
            @window.application.account_manager.switch(nil)
            @window.show_logged_out
            @window.logged_out_view.show_chooser_page
          end
        end

        class CloseOtherTabs < Gio::SimpleAction
          def on_activate
            current_page = @window.tab_view.selected_page
            if current_page
              @window.tab_view.close_other_pages(current_page)
            end
          end
        end

        class NewTab < Gio::SimpleAction
          def on_activate
            content = @window.content_for_current_account
            @window.tab_view.append(content).tap do |page|
              page.title = _("Tab")
              @window.tab_view.selected_page = page
            end
          end
        end

        class RestoreTab < Gio::SimpleAction
          def on_activate
            unless @window.tab_data_queue.empty?
              data = @window.tab_data_queue.shift
              content = @window.content_for_current_account

              @window.tab_view.append(content).tap do |page|
                page.title = data[:title] || "Tab"
                page.child.page = page
                @window.tab_view.selected_page = page
              end
            end
          end
        end

        class CloseCurrentView < Gio::SimpleAction
          def on_activate
            # Nautilus: close current tab/view; if <= 1 tab/page, close the window.
            if @window.tab_view.n_pages > 1
              @window.tab_view.close_page(@window.tab_view.selected_page)
            else
              @window.close
            end
          end
        end

        class TabMoveLeft < Gio::SimpleAction
          def on_activate
            page = @window.current_page
            if page
              @window.tab_view.reorder_backward(page)
            end
          end
        end

        class TabMoveRight < Gio::SimpleAction
          def on_activate
            page = @window.current_page
            if page
              @window.tab_view.reorder_forward(page)
            end
          end
        end

        class GoToTab < Gio::SimpleAction
          def initialize(window)
            super(window, "i")

            # The base hands `on_activate` nothing, and this action is the one given a tab number, so it listens for itself.
            signal_connect("activate") do |_action, parameter|
              on_activate(parameter)
            end
          end

          def on_activate(value = nil)
            if value.is_a?(GLib::Variant)
              num = value.value
            else
              num = value
            end

            if num && num < @window.tab_view.n_pages
              @window.tab_view.selected_page = @window.tab_view.get_nth_page(num)
            end
          end
        end

        class TabMoveNewWindow < Gio::SimpleAction
          def on_activate
            page = @window.current_page
            if page
              PlaatFm::Ui::Window.new(@window.application, create_initial_tab: false).tap do |new_window|
                new_window.present

                @window.tab_view.transfer_page(page, new_window.tab_view, 0)
                if @window.tab_view.n_pages.zero?
                  @window.close
                end
              end
            end
          end

          def update_enabled(menu_page = @window.menu_page)
            n_pages = @window.tab_view.n_pages
            self.enabled = menu_page.nil? || n_pages > 1
          end
        end

        class OpenTabOverview < Gio::SimpleAction
          def initialize(window)
            super("open-tab-overview")
            @window = window
          end

          def on_activate
            @window.tab_overview.open = true
          end
        end

        class Header < Gio::SimpleAction
          def initialize(window)
            super(window, "s")

            signal_connect("activate") do |_action, parameter|
              on_activate(parameter)
            end
          end

          def on_activate(value = nil)
            if value.is_a?(GLib::Variant)
              @window.invoke(value.value)
            else
              @window.invoke(value.to_s)
            end
          end
        end

        class Back < Gio::SimpleAction
          def on_activate
            @window.current_web_view&.go_back
          end
        end

        class Forward < Gio::SimpleAction
          def on_activate
            @window.current_web_view&.go_forward
          end
        end

        class Reload < Gio::SimpleAction
          def on_activate
            @window.current_web_view&.reload
          end
        end

        class ToggleSidebar < Gio::SimpleAction
          def initialize(window)
            super("toggle-sidebar")
            @window = window
          end

          def on_activate
            @window.split_view.show_sidebar = !@window.split_view.show_sidebar?
          end
        end
      end

      def initialize(application)
        super(application)

        self.title = _("plaat.fm")
        self.icon_name = "fm.plaat.app"

        maximized = application.config.maximized
        if maximized
          maximize
        else
          unmaximize
        end

        size = application.config.initial_size
        if size.is_a?(GLib::Variant)
          w, h = size.unpack("ii")
        else
          w, h = size
        end
        set_default_size(w, h)
        set_size_request(360, 294)

        self.content = auth_stack

        add_action(Actions::NewTab.new(self))
        add_action(Actions::CloseCurrentView.new(self))
        add_action(Actions::CloseOtherTabs.new(self))
        add_action(Actions::OpenTabOverview.new(self))
        add_action(Actions::TabMoveLeft.new(self))
        add_action(Actions::TabMoveRight.new(self))
        add_action(Actions::GoToTab.new(self))
        add_action(Actions::RestoreTab.new(self))
        add_action(Actions::LogOut.new(self))
        add_action(Actions::Header.new(self))
        add_action(Actions::Back.new(self))
        add_action(Actions::Forward.new(self))
        add_action(Actions::Reload.new(self))
        add_action(Actions::ToggleSidebar.new(self)).then do |action|
          split_view.bind_property(
            "collapsed", action, "enabled",
            GLib::BindingFlags::SYNC_CREATE
          )
        end

        add_breakpoint(Breakpoints::SmallScreen.new(self))

        ask_to_trust
        activate_action("new-tab")
        restore_active_session

        self.hide_on_close = true

        signal_connect("close-request") do |_window|
          save_window_size!
          false
        end
      end

      def save_window_size!
        width, height = default_size
        application.config.initial_size = GLib::Variant.parse("(#{width}, #{height})")
        application.config.maximized = maximized?
      end

      def auth_stack = @auth_stack ||= Gtk::Stack.new.tap do |auth_stack|
        auth_stack.add_named(logged_out_view, "logged-out")
        auth_stack.add_named(logged_in_view,  "logged-in")
        auth_stack.visible_child_name = "logged-out"
      end

      def ask_to_trust
        application.certificate_manager.signal_connect("untrusted") do |certificates, host, certificate, errors|
          PlaatFm::Ui::CertificateWarningDialog.present(
            host: host,
            certificate: certificate,
            errors: errors,
            parent: self
          ) do |response|
            case response
            when PlaatFm::Ui::CertificateWarningDialog::TRUST
              certificates.trust(certificate, "https://#{host}", permanent: false)
            when PlaatFm::Ui::CertificateWarningDialog::ALWAYS_TRUST
              certificates.trust(certificate, "https://#{host}", permanent: true)
            else
              certificates.reject("https://#{host}")
            end
          end
        end
      end

      def show_logged_in
        auth_stack.visible_child_name = "logged-in"
        #apply_active_session
      end

      def show_logged_out
        auth_stack.visible_child_name = "logged-out"
      end

      # rubocop:disable Nathank/CommentStructure
      #def apply_active_session
      #  session = application&.account_manager&.active_session
      #  if session
      #    web_view = main_view.content_view.web_view
      #    web_view.configure_session(
      #      server_url: session.account.server_url,
      #      username: session.account.username,
      #      token: session.token.to_s,
      #      web_auth: session.web_auth
      #    )
      #  end
      #rescue StandardError => e
      #  Log.warning("Failed to apply active session to WebView: #{e.class}: #{e.message}")
      #end
      # rubocop:enable Nathank/CommentStructure

      def content_for_current_account
        manager = application&.account_manager
        account = manager&.current

        if account
          PlaatFm::Ui::LoggedIn::ConnectionView.new(
            server_url: account.server_url,
            username: account.username,
            token: manager.token(account).to_s,
            web_auth: manager.settings(account)["web_auth"],
            account_id: account.id,
            model_consumer: method(:apply_model),
            credentials_provider: lambda do |&deliver|
              deliver_credentials_for(account, &deliver)
            end
          )
        else
          PlaatFm::Ui::LoggedIn::WebView.new
        end
      end

      def logged_out_view = @logged_out_view ||= PlaatFm::Ui::LoggedOut::MainNavigationView.new(self)
      def logged_in_view  = @logged_in_view  ||= PlaatFm::Ui::LoggedIn::MainNavigationView.new(self)

      def restore_active_session
        application&.account_manager.then do |manager|
          if manager
            if manager.current
              show_logged_in
            else
              logged_out_view.show_chooser_page
            end
          end
        end
      rescue StandardError => e
        Log.warning("Failed to restore active session: #{e.class}: #{e.message}")
        logged_out_view.show_chooser_page
      end

      def toast_overlay = logged_in_view.toast_overlay

      def main_view = logged_in_view.main_page

      def tab_overview = main_view.tab_overview

      def overview = main_view.overview

      def tab_bar = main_view.tab_bar

      def tab_view = main_view.tab_view

      def split_view = main_view.split_view
      def details_split_view = main_view.details_split_view

      def sidebar = main_view.sidebar

      def progress_indicator = main_view.progress_indicator

      def tab_data_queue = main_view.tab_data_queue

      def current_page = main_view.current_page

      def toolbar = main_view.toolbar

      def action_bar = main_view.action_bar

      def tab_menu_model = main_view.tab_menu_model

      def invoke(id, value = nil)
        current_web_view&.invoke(id, value)
      end

      def current_web_view
        current_page&.child.then do |child|
          if child.is_a?(PlaatFm::Ui::LoggedIn::ConnectionView)
            child.web_view
          elsif child.is_a?(PlaatFm::Ui::LoggedIn::WebView)
            child
          end
        end
      end

      def deliver_credentials_for(account, &deliver)
        manager = application.account_manager
        web_auth = manager.settings(account)["web_auth"]
        unless web_auth.is_a?(Hash)
          web_auth = {}
        end

        refresh_token = web_auth["refresh_token"].to_s

        if refresh_token.empty?
          deliver.call(credentials_from(web_auth, account))
        else
          token_refresher.refresh(server_url: account.server_url, refresh_token: refresh_token) do |renewed|
            if renewed
              manager.update(account, web_auth: web_auth.merge(renewed))
              deliver.call(credentials_from(web_auth.merge(renewed), account))
            else
              deliver.call(credentials_from(web_auth, account))
            end
          end
        end
      rescue StandardError => e
        Log.warning("Failed to hand the page its credentials: #{e.class}: #{e.message}")
        deliver.call(credentials_from({}, account))
      end

      def credentials_from(web_auth, account)
        token = web_auth["access_token"].to_s
        if token.empty?
          token = application.account_manager.token(account).to_s
        end

        token_type = web_auth["token_type"].to_s
        if token_type.empty?
          token_type = "Bearer"
        end

        creds = {
          "access_token" => token,
          "token_type" => token_type
        }
        if web_auth["expires_in"]
          creds["expires_in"] = web_auth["expires_in"]
        elsif web_auth["expires_at"]
          creds["expires_in"] = web_auth["expires_at"]
        elsif web_auth["lifetime_ms"]
          # can't easily compute without knowing when it was set; omit
        end
        if web_auth["session_id"]
          creds["session_id"] = web_auth["session_id"]
        end
        creds
      end

      def token_refresher = @token_refresher ||= PlaatFm::Shared::TokenRefresher.new(certificates: application.certificate_manager)

      def apply_model(web_view, channel, model)
        if web_view.equal?(current_web_view)
          main_view.apply(channel, model)
        end
      end

      def menu_page = nil
    end
  end
end
