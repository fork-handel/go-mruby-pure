#!/usr/bin/env ruby
#
# 01_main_page.rb
# Copyright (C) 2026 nathan <nathan@elitedesk>
#
# Distributed under terms of the MIT license.
#

module PlaatFm
  module Ui
    module LoggedIn
      class MainPage < Adwaita::NavigationPage

        def initialize(navigation_view)
          @navigation_view = navigation_view
          @window = navigation_view.window
          super(tab_overview, _("Main"))
          self.tag = "main"
        end

        def tab_overview = @tab_overview ||= Adwaita::TabOverview.new.tap do |tab_overview|
          tab_overview.child = split_view
          tab_overview.view = tab_view
        end

        def split_view = @split_view ||= Adwaita::OverlaySplitView.new.tap do |split_view|
          split_view.sidebar = sidebar
          split_view.content = details_split_view

          split_view.bind_property(
            "show-sidebar",
            content_view.header.show_sidebar_button_widget,
            "active",
            GLib::BindingFlags::BIDIRECTIONAL | GLib::BindingFlags::SYNC_CREATE
          )

          content_view.header.show_sidebar_button_widget.active = split_view.show_sidebar?
        end

        def details_split_view = @details_split_view ||= Adwaita::OverlaySplitView.new.tap do |details_split_view|
          details_split_view.sidebar_position = :end
          details_split_view.sidebar = details
          details_split_view.content = content_view
          details_split_view.show_sidebar = false

          details_split_view.bind_property(
            "show-sidebar",
            content_view.header.show_details_button_widget,
            "active",
            GLib::BindingFlags::BIDIRECTIONAL | GLib::BindingFlags::SYNC_CREATE
          )

          details_split_view.signal_connect("notify::collapsed") do
            details_split_view.show_sidebar = content_view.header.show_details_button_widget.active?
          end
        end

        def tab_view = content_view.body
        def tab_bar = content_view.tab_bar

        def sidebar            = @sidebar            ||= PlaatFm::Ui::LoggedIn::Sidebar.new { |id, value| @window.invoke(id, value) }
        def details            = @details            ||= PlaatFm::Ui::LoggedIn::Details.new { |id, value| @window.invoke(id, value) }
        def tab_menu_model     = @tab_menu_model     ||= PlaatFm::Ui::LoggedIn::TabContextMenu.new
        def progress_indicator = @progress_indicator ||= PlaatFm::Ui::Window::ProgressIndicator.new
        def tab_data_queue     = @tab_data_queue     ||= []

        def current_page = tab_view.selected_page
        def toolbar      = content_view.header
        def action_bar   = content_view.footer

        def apply(channel, model)
          case channel
          when :sidebar_header then sidebar.apply_header(model)
          when :sidebar        then sidebar.apply(model)
          when :content_header then toolbar.apply(model)
          when :details        then details.apply(model)
          when :app_view       then apply_app_view(model)
          when :shell          then split_view.show_sidebar = model["sidebar"] == true
          end
        end

        def apply_app_view(model)
          toolbar.apply_app_view(model)
          split_view.show_sidebar = !toolbar.viewing?
        end

        def content_view = @content_view ||= MainPage::Content.new(@navigation_view) { |id, value| @window.invoke(id, value) }.tap do |content_view|
          content_view.body.tap do |tab_view|
            tab_view.menu_model = tab_menu_model

            can_close_other_tabs = lambda do
              tab_view.n_pages > 1
            end

            can_move_tab_left = lambda do |target_page|
              if target_page
                tab_view.get_page_position(target_page).positive?
              else
                false
              end
            end

            can_move_tab_right = lambda do |target_page|
              if target_page
                tab_view.get_page_position(target_page).then do |position|
                  position < tab_view.n_pages - 1
                end
              else
                false
              end
            end

            tab_view.signal_connect("setup-menu") do |_tab_view, target_page|
              @window.lookup_action("close-other-tabs").then do |action|
                action.enabled = can_close_other_tabs.call
              end

              @window.lookup_action("tab-move-left").then do |action|
                action.enabled = can_move_tab_left.call(target_page)
              end

              @window.lookup_action("tab-move-right").then do |action|
                action.enabled = can_move_tab_right.call(target_page)
              end
            end

            tab_view.signal_connect("notify::n-pages") do
              target_page = current_page

              @window.lookup_action("close-other-tabs").then do |action|
                action.enabled = can_close_other_tabs.call
              end

              @window.lookup_action("tab-move-left").then do |action|
                action.enabled = can_move_tab_left.call(target_page)
              end

              @window.lookup_action("tab-move-right").then do |action|
                action.enabled = can_move_tab_right.call(target_page)
              end
            end

            tab_view.signal_connect("notify::selected-page") do
              target_page = current_page

              @window.lookup_action("close-other-tabs").then do |action|
                action.enabled = can_close_other_tabs.call
              end

              @window.lookup_action("tab-move-left").then do |action|
                action.enabled = can_move_tab_left.call(target_page)
              end

              @window.lookup_action("tab-move-right").then do |action|
                action.enabled = can_move_tab_right.call(target_page)
              end
            end
          end
        end

        class Content < Adwaita::ToolbarView
          class Header < Adwaita::Bin
            extend PlaatFm::Shared::GAccessor

            MIN_CHARS = 7
            BLANK = ""

            g_accessor :show_sidebar_button, type: :boolean, default: false do |value|
              show_sidebar_button_widget.visible = value
            end

            g_accessor :show_view_controls, type: :boolean, default: true do |value|
              view_button.visible = value && !@viewing
            end

            g_accessor :show_history_controls, type: :boolean, default: true do |value|
              history_box.visible = value
            end

            def initialize(&invoke)
              @invoke = invoke
              @syncing = false
              @viewing = false
              @searching = false
              @crumbs = false
              @viewer_ids = {}
              @file_types = false
              @other_types = false

              super()

              self.child = header_bar
            end

            def apply(model)
              @syncing = true

              sync_search(model["search"] || {})
              sync_selection(model["selection"])
              sync_primary(model["primary"])
              sync_path(model["path"] || [])
              sync_details(model["details"])
              fill(view_menu, model["view"] || [])
              fill(current_folder_menu, creatable(model["primary"]), select_all_entry)

              @syncing = false

              primary_slot.fill(model["primaryNodes"] || [])
              retitle
            end

            def apply_app_view(model)
              @syncing = true
              @viewing = model["open"] == true

              viewer_title.title = model["title"].to_s
              viewer_title.subtitle = model["subtitle"].to_s
              close_view_button.visible = @viewing
              view_button.visible = show_view_controls && !@viewing
              sync_viewer_actions(model["actions"] || [])
              fill(viewer_menu, model["menu"] || [])
              viewer_menu_button.visible = @viewing && !(model["menu"] || []).empty?

              @syncing = false
              retitle
            end

            def viewing? = @viewing

            def header_bar = @header_bar ||= Adwaita::HeaderBar.new.tap do |header_bar|
              header_bar.show_title = false
              header_bar.title_widget = title_stack
              header_bar.pack_start(show_sidebar_button_widget)
              header_bar.pack_start(close_view_button)
              header_bar.pack_start(history_box)
              header_bar.pack_end(show_details_button_widget)
              header_bar.pack_end(viewer_menu_button)
              header_bar.pack_end(viewer_actions)
              header_bar.pack_end(search_button)
              header_bar.pack_end(view_button)
              header_bar.pack_end(current_folder_button)
              header_bar.pack_end(new_button)
              header_bar.pack_end(primary)
              header_bar.pack_end(select_all_button)
              header_bar.pack_end(cancel_button)
            end

            def title_stack = @title_stack ||= Gtk::Stack.new.tap do |stack|
              stack.hexpand = true
              stack.hhomogeneous = false
              stack.add_named(window_title, "title")
              stack.add_named(path_scroll,  "pathbar")
              stack.add_named(search_entry, "search")
              stack.add_named(viewer_title, "viewer")
              stack.visible_child_name = "title"
            end

            def window_title = @window_title ||= Adwaita::WindowTitle.new("", "")
            def viewer_title = @viewer_title ||= Adwaita::WindowTitle.new("", "")
            def path_scroll  = @path_scroll  ||= Gtk::ScrolledWindow.new.tap do |scroll|
              scroll.hscrollbar_policy = :external
              scroll.vscrollbar_policy = :never
              scroll.hexpand = true
              scroll.child = path_buttons
            end

            def path_buttons = @path_buttons ||= Gtk::Box.new(:horizontal, 0)
            def search_entry = @search_entry ||= Gtk::SearchEntry.new.tap do |entry|
              entry.hexpand = true
              entry.signal_connect("search-changed") do
                unless @syncing
                  @invoke&.call("search:set:#{entry.text}", nil)
                end
              end
              entry.signal_connect("activate") do
                unless @syncing
                  @invoke&.call("search:submit", nil)
                end
              end
              entry.signal_connect("stop-search") do
                unless @syncing
                  @invoke&.call("search:close", nil)
                end
              end
            end

            def search_button = @search_button ||= Gtk::ToggleButton.new.tap do |button|
              button.icon_name = "edit-find-symbolic"
              button.tooltip_text = _("Search")
              button.signal_connect("toggled") do |toggle|
                unless @syncing
                  if toggle.active?
                    @invoke&.call("search:open", nil)
                  else
                    @invoke&.call("search:close", nil)
                  end
                end
              end
            end

            def history_box = @history_box ||= Gtk::Box.new(:horizontal, 0).tap do |box|
              box.add_css_class("linked")
              box.append(back_button)
              box.append(forward_button)
              box.visible = show_history_controls
            end

            def back_button = @back_button ||= Gtk::Button.new.tap do |button|
              button.icon_name = "go-previous-symbolic"
              button.tooltip_text = _("Back")
              button.action_name = "win.back"
            end

            def forward_button = @forward_button ||= Gtk::Button.new.tap do |button|
              button.icon_name = "go-next-symbolic"
              button.tooltip_text = _("Forward")
              button.action_name = "win.forward"
            end

            def close_view_button = @close_view_button ||= Gtk::Button.new.tap do |button|
              button.icon_name = "go-previous-symbolic"
              button.tooltip_text = _("Close")
              button.visible = false
              button.signal_connect("clicked") do
                unless @syncing
                  @invoke&.call("view:close", nil)
                end
              end
            end

            def view_button = @view_button ||= Gtk::MenuButton.new.tap do |button|
              button.icon_name = "view-list-symbolic"
              button.tooltip_text = _("View Options")
              button.menu_model = view_menu
              button.visible = show_view_controls
            end

            def current_folder_button = @current_folder_button ||= Gtk::MenuButton.new.tap do |button|
              button.icon_name = "view-more-symbolic"
              button.tooltip_text = _("Current Folder Menu")
              button.menu_model = current_folder_menu
            end

            def new_button = @new_button ||= Adwaita::SplitButton.new.tap do |button|
              button.add_css_class("suggested-action")
              button.child = new_face
              button.tooltip_text = _("New")
              button.menu_model = new_other_menu
              button.visible = false
              button.signal_connect("clicked") do
                unless @syncing
                  press_new
                end
              end
            end

            def new_face = @new_face ||= Gtk::Box.new(:horizontal, 6).tap do |box|
              box.append(new_icon)
              box.append(new_label)
            end

            def new_icon          = @new_icon          ||= Gtk::Image.new.tap { |image| image.icon_name = "list-add-symbolic" }
            def new_label         = @new_label         ||= Gtk::Label.new(_("New"))
            def new_files_popover = @new_files_popover ||= Gtk::PopoverMenu.new(nil).tap do |popover|
              popover.menu_model = new_files_menu
              popover.set_parent(new_button)
            end

            def cancel_button = @cancel_button ||= Gtk::Button.new.tap do |button|
              button.label = _("Cancel")
              button.visible = false
              button.signal_connect("clicked") do
                unless @syncing
                  @invoke&.call("selection:cancel", nil)
                end
              end
            end

            def select_all_button = @select_all_button ||= Gtk::Button.new.tap do |button|
              button.label = _("Select All")
              button.visible = false
              button.signal_connect("clicked") do
                unless @syncing
                  @invoke&.call("selection:all", nil)
                end
              end
            end

            def viewer_actions     = @viewer_actions     ||= Gtk::Box.new(:horizontal, 0)
            def primary            = @primary            ||= Gtk::Box.new(:horizontal, 6)
            def viewer_menu_button = @viewer_menu_button ||= Gtk::MenuButton.new.tap do |button|
              button.icon_name = "view-more-symbolic"
              button.tooltip_text = _("File Menu")
              button.menu_model = viewer_menu
              button.visible = false
            end

            def view_menu                  = @view_menu                  ||= Gio::Menu.new
            def new_files_menu             = @new_files_menu             ||= Gio::Menu.new
            def new_other_menu             = @new_other_menu             ||= Gio::Menu.new
            def current_folder_menu        = @current_folder_menu        ||= Gio::Menu.new
            def viewer_menu                = @viewer_menu                ||= Gio::Menu.new
            def primary_slot               = @primary_slot               ||= PlaatFm::Ui::LoggedIn::Slot.new(primary) { |id, value| @invoke&.call(id, value) }
            def show_details_button_widget = @show_details_button_widget ||= Gtk::ToggleButton.new.tap do |show_details_button_widget|
              show_details_button_widget.icon_name = "sidebar-show-right-symbolic"
              show_details_button_widget.tooltip_text = _("Show Details")
              show_details_button_widget.signal_connect("toggled") do
                unless @syncing
                  @invoke&.call("details:toggle", nil)
                end
              end
            end

            def show_sidebar_button_widget = @show_sidebar_button_widget ||= Gtk::ToggleButton.new.tap do |show_sidebar_button_widget|
              show_sidebar_button_widget.icon_name = "sidebar-show-symbolic"
              show_sidebar_button_widget.tooltip_text = _("Show Sidebar")
              show_sidebar_button_widget.visible = show_sidebar_button
            end

            private

              def select_all_entry = [{ "id" => "selection:all", "label" => _("Select All") }]

              def creatable(primary_model)
                [
                  *primary_model&.fetch("files", nil),
                  *primary_model&.fetch("other", nil)
                ].compact
              end

              def fill(model, *groups)
                model.remove_all

                groups.reject(&:empty?).each do |entries|
                  Gio::Menu.new.tap do |section|
                    entries.each { |entry| section.append_item(menu_item(entry)) }
                    model.append_section(nil, section)
                  end
                end
              end

              def menu_item(entry)
                Gio::MenuItem.new(menu_label(entry), nil).tap do |item|
                  item.set_action_and_target_value("win.header", GLib::Variant.new(entry["id"].to_s))
                end
              end

              def menu_label(entry)
                if entry["checked"]
                  "✓ #{entry["label"]}"
                else
                  entry["label"].to_s
                end
              end

              def sync_search(state)
                @searching = state["active"] == true
                unless search_entry.text == state["term"].to_s
                  search_entry.text = state["term"].to_s
                end
                search_button.active = @searching
              end

              def sync_selection(selected)
                [cancel_button, select_all_button].each { |button| button.visible = !selected.nil? }

                if selected
                  window_title.title = _("%{count} selected") % { count: selected["count"] }
                  window_title.subtitle = _("of %{total} items") % { total: selected["total"] }
                  if selected["count"] == selected["total"]
                    select_all_button.label = _("Deselect All")
                  else
                    select_all_button.label = _("Select All")
                  end
                else
                  window_title.title = BLANK
                  window_title.subtitle = BLANK
                end
              end

              def sync_primary(primary_model)
                if primary_model
                  new_label.label = primary_model["label"].to_s
                  new_icon.icon_name = PlaatFm::Ui::LoggedIn::Icons[primary_model["icon"]] || "list-add-symbolic"
                  @file_types = !(primary_model["files"] || []).empty?
                  @other_types = !(primary_model["other"] || []).empty?
                  fill(new_files_menu, primary_model["files"] || [])
                  fill(new_other_menu, primary_model["other"] || [])
                end

                new_button.visible = !primary_model.nil? && !cancel_button.visible? && !@viewing
                current_folder_button.visible = !primary_model.nil? && !@viewing
              end

              def press_new
                if @file_types
                  new_files_popover.popup
                elsif @other_types
                  new_button.popup
                else
                  @invoke&.call("new:primary", nil)
                end
              end

              def sync_path(crumbs)
                while path_buttons.first_child
                  path_buttons.remove(path_buttons.first_child)
                end

                crumbs.each_with_index do |crumb, index|
                  path_buttons.append(path_crumb(crumb, index.zero?, index == crumbs.length - 1))
                end

                @crumbs = !crumbs.empty?
              end

              def path_crumb(crumb, root, current)
                Gtk::Box.new(:horizontal, crumb_spacing(root)).tap do |container|
                  unless root
                    container.append(Gtk::Label.new(File::SEPARATOR).tap { |separator| separator.add_css_class("dimmed") })
                  end
                  container.append(path_button(crumb, root, current))
                end
              end

              def crumb_spacing(root)
                if root
                  6
                else
                  0
                end
              end

              def path_button(crumb, root, current)
                path_label(crumb["label"].to_s, current).then do |label|
                  Gtk::Button.new.tap do |button|
                    button.focus_on_click = false
                    button.add_css_class("flat")
                    button.tooltip_text = crumb["label"].to_s
                    button.child = Gtk::Box.new(:horizontal, crumb_spacing(root)).tap do |child|
                      if root
                        child.append(path_icon(crumb["icon"]))
                      end
                      child.append(label)
                    end

                    if current
                      button.add_css_class("current-dir")
                      label.xalign = 0
                    end

                    button.signal_connect("clicked") do
                      unless @syncing
                        @invoke&.call(crumb["id"].to_s, nil)
                      end
                    end
                  end
                end
              end

              def path_icon(name)
                Gtk::Image.new.tap do |image|
                  if name.to_s.empty?
                    image.icon_name = "folder-remote-symbolic"
                  else
                    image.icon_name = name.to_s
                  end
                  image.add_css_class("dimmed")
                end
              end

              def path_label(name, current)
                minimum = MIN_CHARS
                if current
                  minimum = MIN_CHARS * 4
                end

                Gtk::Label.new(name).tap do |label|
                  label.single_line_mode = true
                  unless current
                    label.add_css_class("dimmed")
                  end

                  if name.length > minimum * 1.5
                    label.width_chars = minimum
                    label.ellipsize = :middle
                  end
                end
              end

              def sync_details(details)
                show_details_button_widget.visible = !details.nil?
                if details
                  show_details_button_widget.active = details["shown"] == true
                end
              end

              def sync_viewer_actions(actions)
                @viewer_ids = {}
                while viewer_actions.first_child
                  viewer_actions.remove(viewer_actions.first_child)
                end

                actions.each do |action|
                  Gtk::Button.new.tap do |button|
                    button.add_css_class("flat")
                    button.tooltip_text = action["label"].to_s
                    button.child = Gtk::Image.new.tap { |image| image.icon_name = PlaatFm::Ui::LoggedIn::Icons[action["icon"]] }
                    @viewer_ids[button] = action["id"].to_s
                    button.signal_connect("clicked") do
                      unless @syncing
                        @invoke&.call(@viewer_ids[button], nil)
                      end
                    end
                    viewer_actions.append(button)
                  end
                end
              end

              def retitle
                if @viewing
                  title_stack.visible_child_name = "viewer"
                elsif @searching
                  title_stack.visible_child_name = "search"
                elsif cancel_button.visible?
                  title_stack.visible_child_name = "title"
                elsif @crumbs
                  title_stack.visible_child_name = "pathbar"
                else
                  title_stack.visible_child_name = "title"
                end
              end
          end

          def initialize(navigation_view, server_url: nil, username: nil, token: nil, web_auth: nil, &invoke)

            @navigation_view = navigation_view
            @invoke = invoke

            @server_url = server_url
            @username   = username
            @token      = token
            @web_auth   = web_auth

            super()

            add_top_bar(header)
            add_top_bar(tab_bar)
            self.content = body
            add_bottom_bar(footer)
          end

          def tab_bar = @tab_bar ||= Adwaita::TabBar.new.tap do |tab_bar|
            tab_bar.view = body
          end

          def header = @header ||= Content::Header.new(&@invoke)
          def body   = @body   ||= Adwaita::TabView.new
          def footer = @footer ||= Gtk::ActionBar.new.tap do |action_bar|
            action_bar.revealed = false
            action_bar.pack_end(Adwaita::TabButton.new.tap do |tab_button|
              tab_button.view = body
              tab_button.action_name = "win.open-tab-overview"
            end)
          end
        end
      end
    end
  end
end
