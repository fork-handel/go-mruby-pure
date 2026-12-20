#!/usr/bin/env ruby
#
# app_image.rb
# Copyright (C) 2026 nathan <nathan@elitedesk>
#
# Distributed under terms of the MIT license.
#

require "fileutils"

module PlaatFm
  module Shared
    class AppImage
      DATA = File.expand_path("../../../data", __dir__).freeze

      def self.running? = !ENV["APPIMAGE"].to_s.empty?

      def initialize(application)
        @app = application
      end

      def install
        path = ENV.fetch("APPIMAGE")
        id = @app.application_id

        write(
          user_data("applications", "#{id}.desktop"),
          read("applications", "#{id}.desktop").sub(/^Exec=.*$/, "Exec=#{path} %u")
        )

        write(
          user_data("dbus-1", "services", "#{id}.service"),
          read("dbus-1", "services", "#{id}.service").sub(/^Exec=.*$/, "Exec=#{path} --gapplication-service")
        )

        write(
          user_data("icons", "hicolor", "512x512", "apps", "#{id}.png"),
          read("#{id}.png")
        )

        Log.info("Registered #{path} with the desktop")
      end

      def user_data(*parts) = File.join(GLib.user_data_dir, *parts)

      private

        def read(*parts) = File.binread(File.join(DATA, *parts))

        def write(path, content)
          FileUtils.mkdir_p(File.dirname(path))
          File.binwrite(path, content)
        end
    end
  end
end
