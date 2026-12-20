#!/usr/bin/env ruby
#
# startup_manager.rb
# Copyright (C) 2026 nathan <nathan@elitedesk>
#
# Distributed under terms of the MIT license.
#

module PlaatFm
  module Shared
    class StartupManager < GLib::Object
      AUTOSTART_FOLDER = "autostart"
      AUTOSTART_DESKTOP_FILE = "plaat-fm-autostart.desktop"
      DBUS_OBJECT_NAME = "org.freedesktop.portal.Desktop"
      DBUS_OBJECT_PATH = "/org/freedesktop/portal/desktop"

      def initialize(application)
        @app = application
        @installed_file = @app.desktop_directory.get_child(AUTOSTART_DESKTOP_FILE)

        config_dir = ENV["XDG_CONFIG_HOME"]
        if config_dir.nil? || config_dir.empty?
          config_dir = GLib.user_config_dir
        end

        @startup_file = Gio::File.new_for_path(config_dir)
                                 .get_child(AUTOSTART_FOLDER)
                                 .get_child(AUTOSTART_DESKTOP_FILE)

        @app.config.settings.signal_connect(
          "changed::#{@app.config.class.setting_key(:run_in_background)}"
        ) do
          sync
        end

        sync
      end

      def sync(run_in_background = @app.config.run_in_background)
        if @app.is_flatpak_sandboxed
          request_background(run_in_background)
        else
          setup(run_in_background)
        end
      end

      def request_background(run_in_background = false)
        bus = Gio.bus_get_sync(Gio::BusType::SESSION, nil)
        background = Gio::DBusProxy.new_sync(
          bus,
          Gio::DBusProxyFlags::NONE,
          nil,
          DBUS_OBJECT_NAME,
          DBUS_OBJECT_PATH,
          "org.freedesktop.portal.Background",
          nil
        )

        options = {
          "reason" => GLib::Variant.new("s", "PlaatFM wants to run in background"),
          "autostart" => GLib::Variant.new("b", run_in_background),
          "commandline" => GLib::Variant.new("as", @app.background_commandline)
        }

        handle = background.call_sync(
          "RequestBackground",
          GLib::Variant.new("(sa{sv})", [@app.application_id, options]),
          Gio::DBusCallFlags::NONE,
          -1,
          nil
        )

        request_path = handle[0]
        Gio::DBusProxy.new_sync(
          bus,
          Gio::DBusProxyFlags::NONE,
          nil,
          DBUS_OBJECT_NAME,
          request_path,
          "org.freedesktop.portal.Request",
          nil
        )
      rescue GLib::Error => e
        Log.warning("Failed to request to run in background: #{e.message}")
      end

      def setup(run_in_background = false)
        if run_in_background
          install
        else
          uninstall
        end
      rescue GLib::Error => e
        Log.warning("Failed to update autostart desktop file: #{e.message}")
      end

      def install
        if @startup_file.query_exists(nil)
          nil
        else
          autostart_dir = @startup_file.parent
          unless autostart_dir.query_exists(nil)
            autostart_dir.make_directory_with_parents(nil)
          end
          if @installed_file.query_exists(nil)
            @installed_file.copy(@startup_file, Gio::FileCopyFlags::NONE, nil)
          else
            Log.warning("Autostart file is not installed!")
          end
        end
      end

      def uninstall
        @startup_file.delete(nil)
      rescue Gio::IOError::NotFound
        # Already removed.
      end
    end
  end
end
