#!/usr/bin/env ruby
#
# success_page.rb
# Copyright (C) 2026 nathan <nathan@elitedesk>
#
# Distributed under terms of the MIT license.
#

module PlaatFm
  module Ui
    module LoggedOut
      class SuccessPage < Adwaita::NavigationPage
        def initialize(navigation_view)
          @navigation_view = navigation_view
          super(toolbar_view, _("Connected"))
          self.tag = "success"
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

        def content = @content ||= SuccessPage::Content.new(@navigation_view)

        class Content < Adwaita::Bin
          def initialize(navigation_view)
            @navigation_view = navigation_view
            super()
            self.child = content_box

            continue_row.signal_connect("activated") do
              #@view.success_page.continue_to_app
            end

            back_row.signal_connect("activated") do
              #@view.show_server_page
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
            clamp.child = inner_box
          end

          def inner_box = @inner_box ||= Gtk::Box.new(:vertical, 18).tap do |box|
            box.append(status_page)
            box.append(actions_list)
          end

          def status_page = @status_page ||= Adwaita::StatusPage.new.tap do |status_page|
            status_page.icon_name = "emblem-ok-symbolic"
            status_page.title = _("Account Connected")
            status_page.description = _("OpenCloud account is ready.")
          end

          def actions_list = @actions_list ||= Gtk::ListBox.new.tap do |list|
            list.selection_mode = :none
            list.add_css_class("boxed-list-separate")
            list.append(continue_row)
            list.append(back_row)
          end

          def continue_row = @continue_row ||= Adwaita::ButtonRow.new.tap do |row|
            row.title = _("Continue")
            row.add_css_class("suggested-action")
          end

          def back_row = @back_row ||= Adwaita::ButtonRow.new.tap do |row|
            row.title = _("_Back")
            row.use_underline = true
          end
        end
      end
    end
  end
end
