#!/usr/bin/env ruby
#
# nodes.rb
# Copyright (C) 2026 nathan <nathan@elitedesk>
#
# Distributed under terms of the MIT license.
#

module PlaatFm
  module Ui
    module LoggedIn
      class Nodes
        CLASSES = {
          "AdwActionRow"         => "Adwaita::ActionRow",
          "AdwAvatar"            => "Adwaita::Avatar",
          "AdwPreferencesGroup"  => "Adwaita::PreferencesGroup",
          "AdwSidebar"           => "Gtk::Box",
          "AdwSidebarItem"       => "Gtk::ListBoxRow",
          "AdwSplitButton"       => "Adwaita::SplitButton",
          "AdwStatusPage"        => "Adwaita::StatusPage",
          "GtkBox"               => "Gtk::Box",
          "GtkButton"            => "Gtk::Button",
          "GtkColumnViewRow"     => "Gtk::ListBoxRow",
          "GtkImage"             => "Gtk::Image",
          "GtkLabel"             => "Gtk::Label",
          "GtkModelButton"       => "Gtk::Button",
          "GtkScrolledWindow"    => "Gtk::ScrolledWindow",
          "GtkSearchBar"         => "Gtk::Entry"
        }.freeze

        ARGS = {
          "AdwAvatar"  => ->(props) { [props["size"] || 32, props["name"].to_s, true] },
          "AdwSidebar" => ->(props) { [:vertical, props["spacing"] || 0] },
          "GtkBox"     => ->(props) { [:vertical, props["spacing"] || 0] }
        }.freeze

        APPLY = {
          "AdwActionRow" => lambda do |row, props|
            row.title = props["title"].to_s
            row.subtitle = props["subtitle"].to_s
          end,
          "AdwPreferencesGroup" => lambda do |group, props|
            group.title = props["title"].to_s
            if props["description"]
              group.description = props["description"].to_s
            end
          end,
          "AdwSplitButton" => lambda do |button, props|
            button.label = props["label"].to_s
          end,
          "AdwStatusPage" => lambda do |page, props|
            page.title = props["title"].to_s
            if props["description"]
              page.description = props["description"].to_s
            end
            page.icon_name = Icons[props["icon"]]
            page.vexpand = true
          end,
          "GtkButton" => lambda do |button, props|
            if props["label"]
              button.label = props["label"].to_s
            end
          end,
          "GtkImage" => lambda do |image, props|
            image.icon_name = Icons[props["name"]]
            if props["size"]
              image.pixel_size = props["size"]
            end
          end,
          "GtkLabel" => lambda do |label, props|
            label.label = props["children"].to_s
            label.xalign = 0
          end,
          "GtkModelButton" => lambda do |button, props|
            button.label = props["label"].to_s
          end,
          "GtkScrolledWindow" => lambda do |scroll, _props|
            scroll.set_policy(:never, :automatic)
            scroll.vexpand = true
          end,
          "GtkSearchBar" => lambda do |entry, props|
            entry.placeholder_text = props["placeholder"].to_s
            entry.primary_icon_name = Icons[props["icon"]]
            entry.margin_start = 6
            entry.margin_end = 6
            entry.margin_bottom = 0
          end
        }.freeze

        STYLES = {
          "bg-adw-accent-bg"      => "suggested-action",
          "bg-adw-destructive-bg" => "destructive-action",
          "bg-primary"            => "suggested-action",
          "bg-destructive"        => "destructive-action"
        }.freeze

        SLOTS = {
          "AdwActionRow"        => { "prefix" => :add_prefix, "suffix" => :add_suffix },
          "AdwPreferencesGroup" => { "children" => :add, "suffix" => :header_suffix= },
          "AdwSidebar"          => { "children" => :append },
          "AdwSidebarItem"      => { "children" => :child= },
          "AdwSplitButton"      => { "children" => :child= },
          "AdwStatusPage"       => { "children" => :child= },
          "GtkBox"              => { "children" => :append },
          "GtkButton"           => { "children" => :child= },
          "GtkColumnViewRow"    => { "children" => :child= },
          "GtkModelButton"      => { "children" => :child= },
          "GtkScrolledWindow"   => { "children" => :rows }
        }.freeze

        def initialize(&invoke)
          @invoke = invoke
          @actions = {}
          @selected = {}
        end

        def build(node)
          node_widget(node).tap do
            @actions.clear
            @selected.clear
          end
        end

        private

          def node_widget(node)
            CLASSES[node["component"].to_s].then do |name|
              if name
                widget(name, node)
              end
            end
          end

          def widget(name, node)
            props = node["props"] || {}

            construct(name, node["component"], props).tap do |built|
              APPLY[node["component"]]&.call(built, props)
              style(built, props["className"])
              if props["selected"]
                @selected[built] = true
              end
              connect(built, node)
              attach(built, node)
            end.then { |built| unwrap(built, node) }
          end

          def unwrap(outer, node)
            nested_row(outer, node).then do |inner|
              if inner
                adopt(outer, inner)
              else
                outer
              end
            end
          end

          def nested_row(outer, node)
            if SLOTS.dig(node["component"], "children") == :child= && outer.child.is_a?(Gtk::ListBoxRow)
              outer.child
            end
          end

          def adopt(outer, inner)
            outer.child = nil
            if @actions.key?(outer)
              @actions[inner] = @actions.delete(outer)
            end
            if @selected.key?(outer)
              @selected[inner] = @selected.delete(outer)
            end
            inner
          end

          def style(built, class_name)
            class_name.to_s.split.each do |token|
              STYLES[token].then do |css|
                if css
                  built.add_css_class(css)
                end
              end
            end
          end

          def construct(name, component, props)
            Object.const_get(name).then do |klass|
              ARGS[component].then do |args|
                if args
                  klass.new(*args.call(props))
                else
                  klass.new
                end
              end
            end
          end

          def connect(built, node)
            (node["actions"] || {}).each do |prop, id|
              case [node["component"], prop]
              in [_, "onChangeText"]
                built.signal_connect("changed") { |entry| @invoke&.call(id, entry.text) }
              in ["GtkColumnViewRow" | "AdwSidebarItem", "onPress"]
                @actions[built] = id
              in ["AdwActionRow", "onPress"]
                built.activatable = true
                built.signal_connect("activated") { @invoke&.call(id, nil) }
              else
                built.signal_connect("clicked") { @invoke&.call(id, nil) }
              end
            end
          end

          def attach(built, node)
            (node["children"] || {}).each do |slot, nodes|
              nodes.filter_map { |child| node_widget(child) }.then do |widgets|
                place(built, SLOTS.dig(node["component"], slot), widgets)
              end
            end
          end

          def place(parent, how, widgets)
            case how
            in :rows   then parent.child = rows(widgets)
            in :child= then parent.child = single(widgets)
            in Symbol  then widgets.each { |widget| parent.public_send(how, widget) }
            else nil
            end
          end

          def rows(widgets)
            ids = {}
            invoke = @invoke

            Gtk::ListBox.new.tap do |list|
              list.add_css_class("navigation-sidebar")
              list.add_css_class("plaat-node-list")
              list.selection_mode = :single

              widgets.each do |row|
                ids[row] = @actions.delete(row)
                list.append(row)
                if @selected.delete(row)
                  list.select_row(row)
                end
              end

              list.signal_connect("row-activated") do |_list, row|
                ids[row].then do |id|
                  if id
                    invoke&.call(id, nil)
                  end
                end
              end
            end
          end

          def single(widgets)
            if widgets.one?
              widgets.first
            else
              boxed(widgets)
            end
          end

          def boxed(widgets)
            Gtk::Box.new(:horizontal, 6).tap do |box|
              widgets.each { |widget| box.append(widget) }
            end
          end
      end
    end
  end
end
