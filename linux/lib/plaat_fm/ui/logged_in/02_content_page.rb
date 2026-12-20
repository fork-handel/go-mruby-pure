#!/usr/bin/env ruby
#
# 02_content_page.rb
# Copyright (C) 2026 nathan <nathan@elitedesk>
#
# Distributed under terms of the MIT license.
#

module PlaatFm
  module Ui
    module LoggedIn
      class ContentPage < Adwaita::NavigationPage

        def initialize(navigation_view)
          @navigation_view = navigation_view
          super(toolbar_view, _("Content"))
          self.tag = "content"
        end

        def toolbar_view = @toolbar_view ||= Adwaita::ToolbarView.new.tap do |toolbar_view|
          toolbar_view.add_top_bar(
            Adwaita::HeaderBar.new.tap do |header_bar|
              header_bar.show_title = false
            end
          )

          toolbar_view.content = Gtk::ScrolledWindow.new.tap do |scrolled_window|
            scrolled_window.hscrollbar_policy = :never
            scrolled_window.vscrollbar_policy = :automatic
            scrolled_window.propagate_natural_height = true
            scrolled_window.child = content
          end
        end

        def content = @content ||= ContentPage::Content.new(@navigation_view)

        class Content < Adwaita::Bin
          def initialize(navigation_view)
            @navigation_view = navigation_view
            super()
            self.child = content_box
          end

          def content_box = @content_box ||= Gtk::Box.new(:vertical, 24).tap do |box|
            box.margin_top = 24
            box.margin_bottom = 24
            box.margin_start = 24
            box.margin_end = 24
            box.valign = :center
            box.vexpand = true
            # rubocop:disable Nathank/CommentStructure
            #box.append(logo_picture)
            #box.append(nested_stack)
            # rubocop:enable Nathank/CommentStructure
          end
        end
      end
    end
  end
end
