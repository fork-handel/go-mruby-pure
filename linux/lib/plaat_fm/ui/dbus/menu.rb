#!/usr/bin/env ruby
#
# menu.rb
# Copyright (C) 2026 nathan <nathan@elitedesk>
#
# Distributed under terms of the MIT license.
#


module PlaatFm
  module Ui
    module DBus
      class Menu < ::DBus::Object
        attr_accessor :commands

        dbus_interface "com.canonical.dbusmenu" do
          dbus_signal :LayoutUpdated, "revision:u, parent:i"
        end

        def initialize(path, &menu_block)
          @menu_block = menu_block
          @version = 3
          @text_direction = "ltr"
          @status = "normal"
          @icon_theme_path = []
          super(path)
        end

        # Memoized menu built from the configured block.
        #
        # @returns [PlaatFm::Shared::DBusMenu] the menu model.
        def menu
          @menu ||= Shared::DBusMenu.build(&(@menu_block || default_menu_block))
        end

        def default_menu_block
          proc do
            item("Open") { commands << :toggle }
            separator
            item("Quit", disposition: :alert) { commands << :quit }
          end
        end

        dbus_interface "com.canonical.dbusmenu" do
          dbus_attr_reader :version, "u"
          dbus_attr_reader :text_direction, "s"
          dbus_attr_reader :status, "s"
          dbus_attr_reader :icon_theme_path, "as"

          dbus_method :GetLayout, "in parentId:i, in recursionDepth:i, in propertyNames:as, out revision:u, out layout:(ia{sv}av)" do |parent_id, depth, properties|
            menu.layout(0, parent_id, depth, properties)
          end

          dbus_method :GetGroupProperties, "in ids:ai, in propertyNames:as, out properties:a(ia{sv})" do |ids, properties|
            [menu.group_properties(ids, properties)]
          end

          dbus_method :GetProperty, "in id:i, in name:s, out value:v" do |id, name|
            [menu.property(id, name) || ""]
          end

          dbus_method :Event, "in id:i, in eventId:s, in data:v, in timestamp:u" do |id, _event_id, _data, _timestamp|
            handler = menu.handlers[id]
            handler && instance_exec(&handler)
          end

          dbus_method :AboutToShow, "in id:i, out needUpdate:b" do |_id|
            [false]
          end

          dbus_method :AboutToShowGroup, "in ids:ai, out updatesNeeded:ai, out idErrors:ai" do |_ids|
            [[], []]
          end

          dbus_method :EventGroup, "in events:a(isvu), out idErrors:ai" do |_events|
            [[]]
          end
        end
      end
    end
  end
end
