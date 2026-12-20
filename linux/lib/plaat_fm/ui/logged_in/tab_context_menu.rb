#!/usr/bin/env ruby
#
# tab_context_menu.rb
# Copyright (C) 2026 nathan <nathan@elitedesk>
#
# Distributed under terms of the MIT license.
#

module PlaatFm
  module Ui
    module LoggedIn
      class TabContextMenu < Gio::Menu
        def initialize
          super()

          append_section(nil, new_tab_section)
          append_section(nil, move_tab_section)
          append_section(nil, close_tab_section)
        end

        def new_tab_section = @new_tab_section ||= Gio::Menu.new.tap do |section|
          section.append("_New Tab",            "win.new-tab")
          section.append("Re_store Closed Tab", "win.restore-tab")
        end

        def move_tab_section = @move_tab_section ||= Gio::Menu.new.tap do |section|
          section.append("Move Tab to New _Window", "win.tab-move-new-window")
          section.append("Move Tab _Left",          "win.tab-move-left")
          section.append("Move Tab _Right",         "win.tab-move-right")
        end

        def close_tab_section = @close_tab_section ||= Gio::Menu.new.tap do |section|
          section.append("_Close Tab",        "win.close-current-view")
          section.append("Close _Other Tabs", "win.close-other-tabs")
        end
      end
    end
  end
end
