#!/usr/bin/env ruby
#
# applicatin.rb
# Copyright (C) 2026 nathan <nathan@elitedesk>
#
# Distributed under terms of the MIT license.
#

require "open3"
require "uri"
require "webkit-gtk"

module PlaatFm
  module Ui
    class Application < Adwaita::Application
      module Actions
        class NewWindow < Gio::SimpleAction
          def on_activate
            PlaatFm::Ui::Window.new(@app).tap do |window|
              window.present
            end
          end
        end

        class CloneWindow < Gio::SimpleAction
          def on_activate
            source = @app.active_window || @app.windows.first

            PlaatFm::Ui::Window.new(@app).tap do |window|
              window.present
            end
          end
        end

        class Quit < Gio::SimpleAction
          def on_activate
            # Nautilus app.quit: orderly close of each window via its canonical close routine
            @app.windows.to_a.each(&:destroy)
            @app.quit
          end
        end

        class Kill < Gio::SimpleAction
          def on_activate
            @app.quit
          end
        end
      end

      NAME               = "plaat.fm"
      SCHEME             = "plaat.fm"
      SCHEMA_ID          = "fm.plaat.app"
      DESCRIPTION        = "Empower your business"
      COPYRIGHT          = "Copyright © 2026 Nathan Kidd."
      RESOURCE_BASE_PATH = "/fm/plaat"

      AUTHORS = [ "Nathan Kidd <nathankidd@hey.com>" ];

      FLAGS = [:handles_open, :handles_command_line]

      # PLAAT_FM_WEB_DIR so a package can say where it installed the bundle, and a checkout needs no setting at all.
      WEB_DIR = ENV.fetch("PLAAT_FM_WEB_DIR", File.expand_path("../../../data/web", __dir__))

      WEB_TYPES = {
        ".css" => "text/css",
        ".html" => "text/html",
        ".js" => "text/javascript",
        ".json" => "application/json",
        ".map" => "application/json",
        ".mjs" => "text/javascript",
        ".png" => "image/png",
        ".svg" => "image/svg+xml",
        ".ttf" => "font/ttf",
        ".wasm" => "application/wasm",
        ".webp" => "image/webp",
        ".woff" => "font/woff",
        ".woff2" => "font/woff2"
      }.freeze

      # ruby-dbus runs its own main loop, so the tray gets a thread and hands work back through its Queue.

      ICON_PATH = File.expand_path("../../../data/fm.plaat.app.png", __dir__).freeze

      attr_reader :database_manager

      def initialize
        super(SCHEMA_ID, FLAGS)

        add_action(Actions::NewWindow.new(self))
        add_action(Actions::CloneWindow.new(self))
        add_action(Actions::Quit.new(self))
        add_action(Actions::Kill.new(self))

        set_accels_for_action("app.new-window",         ["<Primary>n"])
        set_accels_for_action("app.clone-window",       ["<Primary><Shift>n"])
        set_accels_for_action("app.quit",               ["<Primary>q"])
        set_accels_for_action("win.close-current-view", ["<Primary>w"])
        set_accels_for_action("win.new-tab",            ["<Primary>t"])
        set_accels_for_action("win.open-tab-overview",  ["<Shift><Primary>o"])
        set_accels_for_action("win.tab-move-left",      ["<Shift><Primary>Page_Up"])
        set_accels_for_action("win.tab-move-right",     ["<Shift><Primary>Page_Down"])
        set_accels_for_action("win.toggle-sidebar",     ["F9"])

        9.times do |i|
          set_accels_for_action("win.go-to-tab(#{i})", ["<Alt>#{i + 1}"])
        end

        add_main_option("new-window", "n".ord, :none, :none, _("Open a new window"),         nil)
        add_main_option("quit",       "q".ord, :none, :none, _("Quit the running instance"), nil)

        @database_manager = nil
        @held = false

        # The use count is windows plus holds, so a hold is what keeps the app up once the last window closes.
        background = lambda do
          if config.run_in_background == @held
            nil
          elsif config.run_in_background
            hold
            @held = true
          else
            release
            @held = false
          end
        end

        signal_connect("startup") do |app|
          if PlaatFm::Shared::AppImage.running?
            app_image.install
          end

          cloud_provider.export

          @serve = method(:serve).to_proc

          WebKitGtk::WebContext.default.tap do |context|
            context.security_manager.tap do |security|
              security.register_uri_scheme_as_secure(SCHEME)
              security.register_uri_scheme_as_cors_enabled(SCHEME)
            end

            context.register_uri_scheme(SCHEME, &@serve)
          end

          Thread.new do
            tray.run
          rescue StandardError => e
            Log.warning("No tray icon: #{e.class}: #{e.message}")
          end

          Thread.new do
            loop do
              case tray.commands.pop
              when :toggle then GLib::Idle.add { app.activate; false }
              when :quit   then GLib::Idle.add { app.activate_action("quit"); false }
              end
            end
          end

          background.call
          config.settings.signal_connect(
            "changed::#{config.class.setting_key(:run_in_background)}"
          ) do
            background.call
          end

          startup_manager

          Signal.trap("INT") do
            GLib::Idle.add do
              Log.info("Interrupt received, shutting down gracefully...")
              if app.respond_to?(:activate_action)
                app.activate_action("quit")
              else
                app.quit
              end
              false
            end
          end
        end

        signal_connect("activate") do |app|
          window = app.active_window || app.windows.first

          if window
            window.present
          else
            activate_action("new-window")
          end
        end

        # Returns the process exit status.
        signal_connect("command-line") do |app, command_line|
          options = command_line.options_dict

          if options.contains?("quit")
            app.activate_action("quit")
            next 0
          end

          if options.contains?("new-window")
            app.activate_action("new-window")
            next 0
          end

          args = command_line.arguments.drop(1)
          if args.any?
            case args.first
            when "quit", "exit"
              app.activate_action("quit")
              next 0
            when "fs"
              # Forward to cloudfs: plaat.fm fs ... => cloudfs ...
              # Output must go through GApplicationCommandLine so remote invocations receive it on their own stdout/stderr.
              fs_args = args[1..] || []
              begin
                out, err, status = Open3.capture3("cloudfs", *fs_args)
                unless out.empty?
                  command_line.print_literal(out)
                end
                unless err.empty?
                  command_line.printerr_literal(err)
                end
                next status.exitstatus
              rescue Errno::ENOENT => e
                command_line.printerr_literal("#{e.message}\n")
                next 127
              rescue StandardError => e
                command_line.printerr_literal("#{e.class}: #{e.message}\n")
                next 1
              end
            end
          end

          args
            .map { |argument| command_line.create_file_for_arg(argument) }
            .then do |files|
              if files.empty?
                app.activate
              else
                app.open(files, "")
              end
            end

          0
        end

        signal_connect("open") do |app, files, hint|
          files.each do |file|
            if file.uri_scheme == SCHEME
              Log.info("Opening #{file.uri}")
            else
              Log.info("Ignoring #{file.uri}: not a #{SCHEME}:// target")
            end
          end

          app.activate
        end

        signal_connect("shutdown") do |app|
        end

        # notify:: ones

        signal_connect("notify::active-window") do
        end

        signal_connect("notify::screensaver-active") do
        end

        signal_connect("notify::menubar") do
        end

        signal_connect("notify::register-session") do
        end

        signal_connect("notify::is-busy") do
        end

        signal_connect("notify::is-registered") do
        end

        signal_connect("notify::is-remote") do
        end

        signal_connect("notify::application-id") do
        end

        signal_connect("notify::flags") do
        end

        signal_connect("notify::inactivity-timeout") do
        end

        signal_connect("notify::resource-base-path") do
        end

        signal_connect("notify::version") do
        end

        signal_connect("notify::action-group") do
        end

        signal_connect("notify::dark") do
        end

        signal_connect("notify::color-scheme") do
        end

        signal_connect("notify::high-contrast") do
        end
      end

      def config              = @config              ||= PlaatFm::Shared::Configuration.new(self)
      def startup_manager     = @startup_manager     ||= PlaatFm::Shared::StartupManager.new(self)
      def account_manager     = @account_manager     ||= PlaatFm::Shared::AccountManager.new
      def certificate_manager = @certificate_manager ||= PlaatFm::Shared::CertificateManager.new
      def cloud_provider      = @cloud_provider      ||= PlaatFm::Shared::CloudProvider.new(self)
      def tray                = @tray                ||= PlaatFm::Ui::DBus::Tray.build(id: SCHEMA_ID, title: NAME, icon: ICON_PATH)
      def app_image           = @app_image           ||= PlaatFm::Shared::AppImage.new(self)

      def serve(request)
        path = URI.parse(request.uri).then do |uri|
          if uri.host == URI.parse(account_manager.current&.server_url.to_s).host
            file_for(uri.path) || file_for("/index.html")
          end
        end

        if path.nil?
          refuse(request, 404, "Not Found")
        else
          File.binread(path).then do |data|
            request.finish(Gio::MemoryInputStream.new(data), data.bytesize, WEB_TYPES.fetch(File.extname(path), "application/octet-stream"))
          end
        end
      rescue StandardError => e
        Log.warning("#{request.uri}: #{e.class}: #{e.message}")
        refuse(request, 500, "Internal Server Error")
      end

      def refuse(request, status, reason)
        WebKitGtk::URISchemeResponse.new(Gio::MemoryInputStream.new(""), 0).tap do |response|
          response.content_type = "text/plain"
          response.set_status(status, reason)
          request.finish_with_response(response)
        end
      end

      def file_for(path)
        File.expand_path(File.join(WEB_DIR, path)).then do |candidate|
          if candidate.start_with?("#{WEB_DIR}/") && File.file?(candidate)
            candidate
          end
        end
      end

      def is_flatpak_sandboxed
        File.exist?("/.flatpak-info")
      end

      def desktop_directory
        Gio::File.new_for_path(
          File.join(ENV.fetch("PLAAT_FM_DATA_DIR", "/usr/share"), "applications")
        )
      end

      def background_commandline
        ["plaat-fm", "--gapplication-service"]
      end
    end
  end
end
