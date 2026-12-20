#!/usr/bin/env ruby
#
# tray.rb
# Copyright (C) 2026 nathan <nathan@elitedesk>
#
# Distributed under terms of the MIT license.
#

module PlaatFm
  module Ui
    module DBus
      class Tray
        attr_reader :commands

        def self.build(id: "fm.plaat.experiment", title: "fm.plaat", icon: File.join(__dir__, "fm.plaat.gtk.png"), &menu_block)
          new(id: id, title: title, icon: icon, menu_block: menu_block).build
        end

        def initialize(id:, title:, icon:, menu_block:)
          @id = id
          @title = title
          @icon = icon
          @menu_block = menu_block
        end

        def build
          @commands = Queue.new
          @pixmaps = Shared::TrayPixmaps.new(png_path: @icon).render_tray_pixmaps

          @sni = StatusNotifierItem.new("/StatusNotifierItem", @pixmaps, id: @id, title: @title).tap do |item|
            item.commands = @commands
          end

          @menu = Menu.new("/StatusNotifierItem/Menu", &@menu_block).tap do |menu|
            menu.commands = @commands
          end

          self
        end

        def run
          ::DBus.session_bus.tap do |bus|
            "org.freedesktop.StatusNotifierItem-#{Process.pid}-1".tap do |service_name|
              bus.request_service(service_name).tap do |service|
                service.export(@sni)
                service.export(@menu)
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
              rescue ::DBus::Error => e
                if e.name == 'org.freedesktop.DBus.Error.ServiceUnknown'
                  Log.message("Exported #{service_name} (no StatusNotifierWatcher found)")
                else
                  Log.warning("Exported #{service_name} (watcher registration failed: #{e.class}: #{e.name})")
                end
              end

              ::DBus::Main.new.tap do |loop|
                loop << bus
                loop.run
              end
            end
          end
        end
      end
    end
  end
end
