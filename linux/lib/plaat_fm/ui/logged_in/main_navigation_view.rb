#!/usr/bin/env ruby
#
# logged_in_view.rb
# Copyright (C) 2026 nathan <nathan@elitedesk>
#
# Distributed under terms of the MIT license.
#

module PlaatFm
  module Ui
    module LoggedIn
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
          navigation_view.add(main_page)
        end

        def main_page    = @main_page    ||= PlaatFm::Ui::LoggedIn::MainPage.new(self)
        def content_page = @content_page ||= PlaatFm::Ui::LoggedIn::ContentPage.new(self)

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
