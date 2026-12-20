#!/usr/bin/env ruby
#
# status_notifier_item.rb
# Copyright (C) 2026 nathan <nathan@elitedesk>
#
# Distributed under terms of the MIT license.
#

module PlaatFm
  module Ui
    module DBus
      class StatusNotifierItem < ::DBus::Object
        attr_accessor :commands
        attr_accessor :last_toggle

        class << self
          def begin
            commands = Queue.new
            pixmaps = TrayPixmaps.new(png_path: File.join(__dir__, "fm.plaat.gtk.png")).render_tray_pixmaps

            ::DBus.session_bus.tap do |bus|
              "org.freedesktop.StatusNotifierItem-#{Process.pid}-1".tap do |service_name|
                bus.request_service(service_name).tap do |service|
                  service.export(
                    StatusNotifierItem.new('/StatusNotifierItem', pixmaps).tap do |item|
                      item.commands = commands
                    end
                  )

                  service.export(
                    PlaatFm::Ui::DBus::Menu.new('/StatusNotifierItem/Menu').tap do |menu|
                      menu.commands = commands
                    end
                  )
                end

                begin
                  bus.service('org.kde.StatusNotifierWatcher').then do |watcher_service|
                    watcher_service.object('/StatusNotifierWatcher').then do |watcher|
                      #watcher.introspect
                      watcher.default_iface = 'org.kde.StatusNotifierWatcher'
                      watcher.RegisterStatusNotifierItem(service_name)
                      Log.message("Exported #{service_name} and registered with StatusNotifierWatcher")
                    end
                  end

                  loop = ::DBus::Main.new.tap do |loop|
                    loop << bus
                    loop.run
                  end
                rescue ::DBus::Error => e
                  if e.name == 'org.freedesktop.DBus.Error.ServiceUnknown'
                    Log.message("Exported #{service_name} (no StatusNotifierWatcher found)")
                  else
                    Log.warning("Exported #{service_name} (watcher registration failed: #{e.class}: #{e.name})")
                  end
                end
              end
            end
          end
        end

        def initialize(path, pixmaps, id: "fm.plaat.experiment", title: "fm.plaat")
          @category = "ApplicationStatus"
          @id = id
          @title = title
          @status = "Active"
          @window_id = 0
          @icon_name = ""
          @icon_pixmap = pixmaps
          @overlay_icon_name = ""
          @overlay_icon_pixmap = []
          @attention_icon_name = ""
          @attention_icon_pixmap = []
          @attention_movie_name = ""
          @icon_theme_path = ""
          @menu = "/StatusNotifierItem/Menu"
          @item_is_menu = false
          @tool_tip = ["", pixmaps.first || [0, 0, []], title, ""]
          super(path)
        end

        [
          "org.freedesktop.StatusNotifierItem",
          "org.kde.StatusNotifierItem",
        ].each do |interface_name|
          dbus_interface interface_name do
            dbus_attr_reader :category, "s"
            dbus_attr_reader :id, "s"
            dbus_attr_reader :title, "s"
            dbus_attr_reader :status, "s"
            dbus_attr_reader :window_id, "i"
            dbus_attr_reader :icon_name, "s"
            dbus_attr_reader :icon_pixmap, "a(iiay)"
            dbus_attr_reader :overlay_icon_name, "s"
            dbus_attr_reader :overlay_icon_pixmap, "a(iiay)"
            dbus_attr_reader :attention_icon_name, "s"
            dbus_attr_reader :attention_icon_pixmap, "a(iiay)"
            dbus_attr_reader :attention_movie_name, "s"
            dbus_attr_reader :icon_theme_path, "s"
            dbus_attr_reader :menu, "o"
            dbus_attr_reader :item_is_menu, "b"
            dbus_attr_reader :tool_tip, "(sa(iiay)ss)"

            dbus_method :Activate, "in x:i, in y:i" do |_x, _y|
              try_emit_toggle("Activate")
            end

            dbus_method :SecondaryActivate, "in x:i, in y:i" do |_x, _y|
              try_emit_toggle("SecondaryActivate")
            end

            dbus_method :Scroll, "in delta:i, in orientation:s" do |_delta, _orientation|
            end

            dbus_method :ContextMenu, "in x:i, in y:i" do |_x, _y|
            end
          end
        end

        def try_emit_toggle(source)
          now = Process.clock_gettime(Process::CLOCK_MONOTONIC)

          unless last_toggle && (now - last_toggle) < 0.3
            self.last_toggle = now
            commands << :toggle
          end
        end
      end
    end
  end
end

