#!/usr/bin/env ruby
#
# auth_page.rb
# Copyright (C) 2026 nathan <nathan@elitedesk>
#
# Distributed under terms of the MIT license.
#

module PlaatFm
  module Ui
    module LoggedOut
      class AuthPage < Adwaita::NavigationPage
        def initialize(navigation_view)
          @navigation_view = navigation_view
          super(toolbar_view, _("Sign In"))
          self.tag = "auth"
        end

        def toolbar_view = @toolbar_view ||= Adwaita::ToolbarView.new.tap do |toolbar_view|
          toolbar_view.add_top_bar(
            Adwaita::HeaderBar.new.tap do |header_bar|
              header_bar.show_title = false
            end
          )
          toolbar_view.content = window_handle
        end

        def window_handle = @window_handle ||= Gtk::WindowHandle.new.tap do |window_handle|
          window_handle.child = content_scroller
        end

        def content_scroller = @content_scroller ||= Gtk::ScrolledWindow.new.tap do |scrolled_window|
          scrolled_window.hscrollbar_policy = :never
          scrolled_window.vscrollbar_policy = :automatic
          scrolled_window.propagate_natural_height = true
          scrolled_window.child = content
        end

        def content = @content ||= AuthPage::Content.new(@navigation_view)

        # rubocop:disable Nathank/CommentStructure
        #def copy_auth_link
        #  auth_url = @view.auth_url
        #  if auth_url && !auth_url.empty?
        #    display = @view.window.display
        #    if display
        #      clipboard = display.clipboard
        #      if clipboard
        #        clipboard.set(auth_url)
        #      end
        #    end
        #    @view.show_toast(_("Authorization link copied"))
        #  else
        #    @view.show_toast(_("No authorization link yet"))
        #  end
        #end
        # rubocop:enable Nathank/CommentStructure

        class Content < Adwaita::Bin
          def initialize(navigation_view)
            @navigation_view = navigation_view
            super()
            self.child = content_box

            waiting_page.copy_row.signal_connect("activated") do
              #@view.auth_page.copy_auth_link
            end

            waiting_page.cancel_row.signal_connect("activated") do
              #@view.auth_page.cancel_auth
            end

            completing_page.cancel_row.signal_connect("activated") do
              #@view.auth_page.cancel_auth
            end

            error_page.retry_row.signal_connect("activated") do
              #@view.auth_page.retry_auth
            end

          end

          def content_box = @content_box ||= Gtk::Box.new(:vertical, 24).tap do |box|
            box.margin_top = 24
            box.margin_bottom = 24
            box.margin_start = 24
            box.margin_end = 24
            box.append(clamp)
          end

          def clamp = @clamp ||= Adwaita::Clamp.new.tap do |clamp|
            clamp.maximum_size = 420
            clamp.child = stack
          end

          def stack = @stack ||= Gtk::Stack.new.tap do |stack|
            stack.add_named(waiting_page,    "waiting")
            stack.add_named(completing_page, "completing")
            stack.add_named(error_page,      "error")
            stack.visible_child_name = "waiting"
          end

          def show_waiting    = stack.visible_child_name = "waiting"
          def show_completing = stack.visible_child_name = "completing"

          def show_error(message)
            error_page.message = message
            stack.visible_child_name = "error"
          end

          def waiting_page    = @waiting_page    ||= Content::Waiting.new
          def completing_page = @completing_page ||= Content::Completing.new
          def error_page      = @error_page      ||= Content::Error.new

          class Waiting < Adwaita::StatusPage
            def initialize
              super()

              self.icon_name = "web-browser-symbolic"
              self.title = _("Sign In")
              self.description = _("Sign in to OpenCloud with your browser")

              wait_label.label = _("Waiting for authorization in your browser…")
              wait_label.visible = true
              spinner.visible = true

              self.child = actions_box
            end

            def actions_box = @actions_box ||= Gtk::Box.new(:vertical, 18).tap do |box|
              box.append(spinner)
              box.append(wait_label)
              box.append(action_list)
            end

            def spinner = @spinner ||= Adwaita::Spinner.new.tap do |spinner|
              spinner.height_request = 32
              spinner.width_request = 32
            end

            def wait_label = @wait_label ||= Gtk::Label.new.tap do |label|
              label.wrap = true
              label.justify = :center
              label.add_css_class("dim-label")
            end

            def action_list = @action_list ||= Gtk::ListBox.new.tap do |list|
              list.selection_mode = :none
              list.add_css_class("boxed-list-separate")
              list.append(copy_row)
              list.append(cancel_row)
            end

            def copy_row = @copy_row ||= Adwaita::ButtonRow.new.tap do |row|
              row.title = _("_Copy Link")
              row.use_underline = true
              row.start_icon_name = "edit-copy-symbolic"
            end

            def cancel_row = @cancel_row ||= Adwaita::ButtonRow.new.tap do |row|
              row.title = _("_Cancel")
              row.use_underline = true
            end
          end

          class Completing < Adwaita::StatusPage
            def initialize
              super()

              self.icon_name = "emblem-synchronizing-symbolic"
              self.title = _("Completing sign-in")
              self.description = _("Authorization received. Completing sign-in…")

              wait_label.label = _("Completing sign-in…")
              wait_label.visible = true
              spinner.visible = true

              self.child = actions_box
            end

            def actions_box = @actions_box ||= Gtk::Box.new(:vertical, 18).tap do |box|
              box.append(spinner)
              box.append(wait_label)
              box.append(action_list)
            end

            def spinner = @spinner ||= Adwaita::Spinner.new.tap do |spinner|
              spinner.height_request = 32
              spinner.width_request = 32
            end

            def wait_label = @wait_label ||= Gtk::Label.new.tap do |label|
              label.wrap = true
              label.justify = :center
              label.add_css_class("dim-label")
            end

            def action_list = @action_list ||= Gtk::ListBox.new.tap do |list|
              list.selection_mode = :none
              list.add_css_class("boxed-list-separate")
              list.append(cancel_row)
            end

            def cancel_row = @cancel_row ||= Adwaita::ButtonRow.new.tap do |row|
              row.title = _("_Cancel")
              row.use_underline = true
            end
          end

          class Error < Adwaita::StatusPage
            attr_reader :message

            def initialize(message = nil)
              @message = message
              super()

              self.icon_name = "dialog-error-symbolic"
              self.title = _("Could not sign in")
              self.description = @message.to_s

              wait_label.visible = false
              spinner.visible = false

              self.child = actions_box
            end

            def message=(message)
              @message = message
              self.description = message.to_s
            end

            def actions_box = @actions_box ||= Gtk::Box.new(:vertical, 18).tap do |box|
              box.append(spinner)
              box.append(wait_label)
              box.append(action_list)
            end

            def spinner = @spinner ||= Adwaita::Spinner.new.tap do |spinner|
              spinner.height_request = 32
              spinner.width_request = 32
            end

            def wait_label = @wait_label ||= Gtk::Label.new.tap do |label|
              label.wrap = true
              label.justify = :center
              label.add_css_class("dim-label")
            end

            def action_list = @action_list ||= Gtk::ListBox.new.tap do |list|
              list.selection_mode = :none
              list.add_css_class("boxed-list-separate")
              list.append(retry_row)
            end

            def retry_row = @retry_row ||= Adwaita::ButtonRow.new.tap do |row|
              row.title = _("_Try Again")
              row.use_underline = true
              row.add_css_class("suggested-action")
            end

          end
        end
      end
    end
  end
end
