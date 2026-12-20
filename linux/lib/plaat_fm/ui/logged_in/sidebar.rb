#!/usr/bin/env ruby
#
# sidebar.rb
# Copyright (C) 2026 nathan <nathan@elitedesk>
#
# Distributed under terms of the MIT license.
#

module PlaatFm
  module Ui
    module LoggedIn
      class Sidebar < Adwaita::ToolbarView
        BLANK = ""

        def initialize(&invoke)
          @invoke = invoke
          @syncing = false
          @item_ids = {}

          super()

          add_top_bar(header)
          self.content = body
          add_bottom_bar(footer)
        end

        def apply_header(model)
          @syncing = true

          (model["apps"] || []).then do |apps|
            (model["appSettings"] || []).then do |settings|
              app_label.label = title_for(model, apps + settings)
              app_button.menu_model = sections_menu([apps, settings])
            end
          end

          search_button.active = (model["search"] || {})["active"] == true
          menu_button.menu_model = main_menu(model["menu"] || [], model["notifications"] || [])

          @syncing = false
        end

        def apply(model)
          @syncing = true

          sync_items(model["items"] || [])
          sync_account(model["account"])
          sync_quota(model["quota"])

          @syncing = false

          main_slot.fill(model["main"] || [])
          bottom_slot.fill(model["bottom"] || [])
        end

        def header = @header ||= Adwaita::HeaderBar.new.tap do |header_bar|
          header_bar.show_title = false
          header_bar.pack_start(app_button)
          header_bar.pack_end(menu_button)
          header_bar.pack_end(search_button)
        end

        def app_button = @app_button ||= Gtk::MenuButton.new.tap do |menu_button|
          menu_button.add_css_class("flat")
          menu_button.child = app_label
          menu_button.tooltip_text = _("Switch App")
        end

        def app_label = @app_label ||= Gtk::Label.new(_("plaat.fm")).tap do |label|
          label.ellipsize = :end
          label.xalign = 0
        end

        def menu_button = @menu_button ||= Gtk::MenuButton.new.tap do |button|
          button.icon_name = "open-menu-symbolic"
          button.tooltip_text = _("Main Menu")
        end

        def search_button = @search_button ||= Gtk::ToggleButton.new.tap do |button|
          button.icon_name = "edit-find-symbolic"
          button.tooltip_text = _("Search")
          button.signal_connect("toggled") do
            unless @syncing
              @invoke&.call("search:toggle", nil)
            end
          end
        end

        def body = @body ||= Gtk::Box.new(:vertical, 0).tap do |box|
          box.append(nav_scroll)
          box.append(main)
        end

        def nav_scroll = @nav_scroll ||= Gtk::ScrolledWindow.new.tap do |scroll|
          scroll.hscrollbar_policy = :never
          scroll.vscrollbar_policy = :automatic
          scroll.child = nav_list
        end

        def nav_list = @nav_list ||= Gtk::ListBox.new.tap do |list|
          list.add_css_class("navigation-sidebar")
          list.selection_mode = :single
          list.signal_connect("row-activated") do |_list, row|
            unless @syncing
              @item_ids[row].then do |id|
                if id
                  @invoke&.call(id, nil)
                end
              end
            end
          end
        end

        def main   = @main   ||= Gtk::Box.new(:vertical, 0)
        def bottom = @bottom ||= Gtk::Box.new(:vertical, 0)
        def footer = @footer ||= Gtk::Box.new(:vertical, 0).tap do |box|
          box.append(transfer_indicator.build)
          box.append(bottom)
          box.append(quota_bar)
          box.append(account_button)
          box.append(log_out_button)
        end

        def quota_bar = @quota_bar ||= Gtk::ProgressBar.new.tap do |bar|
          bar.show_text = true
          bar.margin_start = 12
          bar.margin_end = 12
          bar.margin_bottom = 6
          bar.visible = false
        end

        def account_button = @account_button ||= Gtk::Button.new.tap do |button|
          button.add_css_class("flat")
          button.visible = false
          button.child = account_face
          button.signal_connect("clicked") do
            unless @syncing
              @invoke&.call("account", nil)
            end
          end
        end

        def account_face = @account_face ||= Gtk::Box.new(:horizontal, 12).tap do |box|
          box.margin_start = 6
          box.margin_end = 6
          box.append(account_avatar)
          box.append(account_label)
        end

        def account_avatar = @account_avatar ||= Adwaita::Avatar.new(24, "", true)
        def account_label  = @account_label  ||= Gtk::Label.new("").tap do |label|
          label.ellipsize = :end
          label.xalign = 0
          label.hexpand = true
        end

        def log_out_button = @log_out_button ||= Gtk::Button.new.tap do |button|
          button.label = _("Log Out")
          button.action_name = "win.log-out"
          button.hexpand = true
        end

        def main_slot          = @main_slot          ||= PlaatFm::Ui::LoggedIn::Slot.new(main)   { |id, value| @invoke&.call(id, value) }
        def bottom_slot        = @bottom_slot        ||= PlaatFm::Ui::LoggedIn::Slot.new(bottom) { |id, value| @invoke&.call(id, value) }
        def transfer_indicator = @transfer_indicator ||= PlaatFm::Ui::LoggedIn::TransferIndicator.new

        private

          def title_for(model, entries)
            title = model["title"].to_s
            if title.empty?
              entries.find { |entry| entry["checked"] }.then do |current|
                if current
                  current["label"].to_s
                else
                  _("plaat.fm")
                end
              end
            else
              title
            end
          end

          def sync_items(items)
            nav_scroll.visible = !items.empty?
            nav_scroll.vexpand = !items.empty?
            @item_ids = {}

            while nav_list.first_child
              nav_list.remove(nav_list.first_child)
            end

            items.each do |item|
              Gtk::ListBoxRow.new.tap do |row|
                row.child = item_face(item)
                @item_ids[row] = item["id"].to_s
                nav_list.append(row)
                if item["checked"]
                  nav_list.select_row(row)
                end
              end
            end
          end

          def item_face(item)
            Gtk::Box.new(:horizontal, 12).tap do |box|
              PlaatFm::Ui::LoggedIn::Icons[item["icon"]].then do |icon|
                if icon
                  box.append(Gtk::Image.new.tap { |image| image.icon_name = icon })
                end
              end
              box.append(Gtk::Label.new(item["label"].to_s).tap { |label| label.xalign = 0 })
            end
          end

          def sync_account(account)
            account_button.visible = !account.nil?
            if account
              account_label.label = account["name"].to_s
              account_avatar.text = account["name"].to_s
            else
              account_label.label = BLANK
              account_avatar.text = BLANK
            end
          end

          def sync_quota(quota)
            quota_bar.visible = !quota.nil?
            if quota
              quota_bar.fraction = quota["fraction"].to_f
              quota_bar.text = quota["label"].to_s
            end
          end

          def sections_menu(sections)
            Gio::Menu.new.tap do |menu|
              sections.each do |entries|
                unless entries.empty?
                  Gio::Menu.new.tap do |section|
                    entries.each { |entry| section.append_item(menu_item(entry)) }
                    menu.append_section(nil, section)
                  end
                end
              end
            end
          end

          def main_menu(entries, notifications)
            Gio::Menu.new.tap do |menu|
              unless entries.empty?
                Gio::Menu.new.tap do |section|
                  entries.each { |entry| section.append_item(menu_item(entry)) }
                  menu.append_section(nil, section)
                end
              end

              unless notifications.empty?
                Gio::Menu.new.tap do |section|
                  Gio::Menu.new.tap do |inner|
                    notifications.each { |entry| inner.append_item(menu_item(entry)) }
                    section.append_submenu(_("Notifications"), inner)
                  end
                  menu.append_section(nil, section)
                end
              end

              Gio::Menu.new.tap do |section|
                section.append(_("New Window"), "app.new-window")
                section.append(_("New Tab"),    "win.new-tab")
                menu.append_section(nil, section)
              end

              Gio::Menu.new.tap do |section|
                section.append(_("Log Out"), "win.log-out")
                section.append(_("Quit"),    "app.quit")
                menu.append_section(nil, section)
              end
            end
          end

          def menu_item(entry)
            Gio::MenuItem.new(menu_label(entry), nil).tap do |item|
              item.set_action_and_target_value("win.header", GLib::Variant.new(entry["id"].to_s))
            end
          end

          def menu_label(entry)
            [
              check_mark(entry),
              entry["label"].to_s,
              badge(entry)
            ].join
          end

          def check_mark(entry)
            if entry["checked"]
              "✓ "
            else
              ""
            end
          end

          def badge(entry)
            if entry["badge"]
              " (#{entry["badge"]})"
            else
              ""
            end
          end
      end
    end
  end
end
