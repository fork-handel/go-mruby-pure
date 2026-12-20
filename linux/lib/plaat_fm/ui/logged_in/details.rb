#!/usr/bin/env ruby
#
# details.rb
# Copyright (C) 2026 nathan <nathan@elitedesk>
#
# Distributed under terms of the MIT license.
#

module PlaatFm
  module Ui
    module LoggedIn
      class Details < Adwaita::Bin
        def initialize(&invoke)
          @invoke = invoke
          @syncing = false

          super()

          self.child = pane
        end

        def apply(model)
          title.title = model["title"].to_s
          title.subtitle = model["subtitle"].to_s

          root_slot.fill(model["nodes"] || [])
          sync_page(model["page"])
        end

        def pane = @pane ||= Adwaita::NavigationView.new.tap do |pane|
          pane.add(root_page)
          pane.signal_connect("popped") do |_pane, _page|
            unless @syncing
              @invoke&.call("panel:", nil)
            end
          end
        end

        def root_page = @root_page ||= Adwaita::NavigationPage.new(root_view, _("Details")).tap do |page|
          page.tag = "details-root"
        end

        def root_view = @root_view ||= Adwaita::ToolbarView.new.tap do |view|
          view.add_top_bar(header)
          view.content = root_scroll
        end

        def header = @header ||= Adwaita::HeaderBar.new.tap do |header_bar|
          header_bar.title_widget = title
        end

        def title       = @title       ||= Adwaita::WindowTitle.new("", "")
        def root_scroll = @root_scroll ||= Gtk::ScrolledWindow.new.tap do |scroll|
          scroll.hscrollbar_policy = :never
          scroll.vscrollbar_policy = :automatic
          scroll.child = root_box
        end

        def root_box = @root_box ||= Gtk::Box.new(:vertical, 12).tap do |box|
          box.margin_top = 12
          box.margin_bottom = 12
          box.margin_start = 12
          box.margin_end = 12
        end

        def sub_page = @sub_page ||= Adwaita::NavigationPage.new(sub_view, "").tap do |page|
          page.tag = "details-sub"
        end

        def sub_view = @sub_view ||= Adwaita::ToolbarView.new.tap do |view|
          view.add_top_bar(Adwaita::HeaderBar.new)
          view.content = sub_scroll
        end

        def sub_scroll = @sub_scroll ||= Gtk::ScrolledWindow.new.tap do |scroll|
          scroll.hscrollbar_policy = :never
          scroll.vscrollbar_policy = :automatic
          scroll.child = sub_box
        end

        def sub_box = @sub_box ||= Gtk::Box.new(:vertical, 12).tap do |box|
          box.margin_top = 12
          box.margin_bottom = 12
          box.margin_start = 12
          box.margin_end = 12
        end

        def root_slot = @root_slot ||= PlaatFm::Ui::LoggedIn::Slot.new(root_box) { |id, value| @invoke&.call(id, value) }
        def sub_slot  = @sub_slot  ||= PlaatFm::Ui::LoggedIn::Slot.new(sub_box)  { |id, value| @invoke&.call(id, value) }

        private

          def sync_page(page)
            @syncing = true

            if page
              sub_page.title = page["title"].to_s
              sub_slot.fill(page["nodes"] || [])
              unless pane.visible_page == sub_page
                pane.push(sub_page)
              end
            else
              if pane.visible_page == sub_page
                pane.pop
              end
            end

            @syncing = false
          end
      end
    end
  end
end
