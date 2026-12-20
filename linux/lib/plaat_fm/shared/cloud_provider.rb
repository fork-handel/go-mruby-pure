#!/usr/bin/env ruby
# frozen_string_literal: true

require "fileutils"
require "uri"

require "libcloudproviders"
require_relative "../../../core_ext/kernel"
require_relative "cloudfs"

module PlaatFm
  module Shared
    class CloudProvider
      module Actions
        class Open < Gio::SimpleAction
          def on_activate
            @app.activate_action("new-window")
          end
        end
      end

      NAME = "plaat.fm"
      BUS_NAME = "fm.plaat.CloudProviders"
      OBJECT_PATH = "/fm/plaat/CloudProviders"
      ICON = "fm.plaat.app"
      ICON_PATH = File.join("icons", "hicolor", "512x512", "apps", "#{ICON}.png").freeze
      MOUNT_PREFIX = "plaat-fm-"
      POLL_SECONDS = 5
      DATA = File.expand_path("../../../data", __dir__).freeze
      GROUP = "org.freedesktop.CloudProviders"

      def initialize(application)
        @app = application
        @mounts = {}
        @polling = false
      end

      def register
        if registered?
          nil
        else
          prepare_home_data_dirs.find { |dir| File.writable?(File.join(dir, "applications")) }.then do |dir|
            if dir
              install_registration(dir)
            else
              Log.warning("No XDG_DATA_DIRS entry under #{Dir.home} is writable, so the cloud provider cannot register")
            end
          end
        end
      rescue StandardError => e
        Log.warning("Could not register the cloud provider: #{e.class}: #{e.message}")
      end

      def export
        register

        @connection = Gio.bus_get_sync(Gio::BusType::SESSION)

        # Owned before the exporter publishes: the exporter does not take the name itself, and a consumer that resolves the name before the object manager is up gives up for good.
        Gio.bus_own_name(Gio::BusType::SESSION, BUS_NAME, Gio::BusNameOwnerFlags::NONE)

        @provider = ::CloudProviders::ProviderExporter.new(@connection, BUS_NAME, OBJECT_PATH).tap do |provider|
          provider.name = NAME
        end

        reap_orphans

        @rows = @app.account_manager.accounts.map do |account|
          path = files(account)
          FileUtils.mkdir_p(path)
          ensure_mount(account, path)

          ::CloudProviders::AccountExporter.new(@provider, account.id.tr("-", "_")).tap do |row|
            @mounts[row] = mount_name(account)

            row.name = "#{account.username}@#{URI.parse(account.server_url).host}"
            row.path = path
            row.icon = icon
            row.set_status(::CloudProviders::AccountStatus::IDLE)

            row.action_group = Gio::SimpleActionGroup.new.tap do |group|
              group.add_action(Actions::Open.new(@app))
            end

            row.menu_model = Gio::Menu.new.tap do |menu|
              menu.append(_("Open"), "cloudprovider.open")
            end
          end
        end

        watch_mounts

        Log.info("Exported #{@rows.length} cloud provider row(s) as #{BUS_NAME} at #{OBJECT_PATH}")
      end

      def files(account) = File.join(GLib.user_data_dir, NAME, "files", account.id)

      private

        def registered?
          GLib.system_data_dirs.any? { |dir| declared_in?(dir) }
        end

        def declared_in?(dir)
          Dir.glob(File.join(dir, "{applications,cloud-providers}", "*.{desktop,ini}")).any? do |path|
            declares?(path)
          end
        end

        def home_data_dirs
          GLib.system_data_dirs.select { |dir| File.expand_path(dir.to_s).start_with?("#{Dir.home}/") }
        end

        def prepare_home_data_dirs
          home_data_dirs.each do |dir|
            File.join(dir, "applications").then do |applications|
              FileUtils.mkdir_p(applications)
              Log.info("Prepared #{applications} for the cloud provider registration")
            rescue StandardError => e
              Log.warning("Could not create #{applications}: #{e.class}: #{e.message}")
            end
          end
        end

        def install_registration(dir)
          File.join(dir, ICON_PATH).then do |path|
            FileUtils.mkdir_p(File.dirname(path))
            File.binwrite(path, File.binread(File.join(DATA, "#{ICON}.png")))
          end

          File.join(dir, "applications", "#{@app.application_id}.desktop").then do |path|
            FileUtils.mkdir_p(File.dirname(path))
            File.binwrite(path, File.binread(File.join(DATA, "applications", "#{@app.application_id}.desktop")))
            Log.info("Registered the cloud provider at #{path}")
          end
        end

        # A themed name only resolves where the icon is installed, and the consumer is another process; the file beside the app always resolves.
        # @returns [Gio::Icon] the largest icon this build ships.
        def icon
          @icon ||= icon_path.then do |path|
            if path
              Gio::FileIcon.new(Gio::File.new_for_path(path))
            else
              Gio::ThemedIcon.new(ICON)
            end
          end
        end

        def icon_path
          ([GLib.user_data_dir] + GLib.system_data_dirs)
            .flat_map { |dir| Dir.glob(File.join(dir, "icons", "hicolor", "*", "apps", "#{ICON}.png")) }
            .max_by { |path| path[%r{/(\d+)x}, 1].to_i }
            .then { |installed| installed || shipped_icon_path }
        rescue StandardError
          shipped_icon_path
        end

        def shipped_icon_path
          File.join(DATA, "#{ICON}.png").then do |path|
            if File.exist?(path)
              path
            end
          end
        end

        def declares?(path)
          GLib::KeyFile.new.then do |keys|
            keys.load_from_file(path, :none)
            keys.get_string(GROUP, "BusName") == BUS_NAME
          end
        rescue StandardError, GLib::Error
          false
        end

        def ensure_mount(account, mountpoint)
          Thread.new do
            name = mount_name(account)
            root = File.join(Shared::Configuration::STATE_DIR, "cloudfs", name, "root")
            token = @app.account_manager.token(account)
            if token.to_s.empty?
              next
            end

            FileUtils.mkdir_p(root)
            FileUtils.mkdir_p(mountpoint)

            if PlaatFm::Shared::Cloudfs.running?(name)
              Log.info("Adopted the running cloudfs mount #{name}")
            elsif PlaatFm::Shared::Cloudfs.configured?(name)
              PlaatFm::Shared::Cloudfs.auth_set(name: name, username: account.username, password: token)
              PlaatFm::Shared::Cloudfs.up(name)
            else
              PlaatFm::Shared::Cloudfs.add(
                name: name,
                root: root,
                mountpoint: mountpoint,
                remote: remote_url(account),
                remote_user: account.username,
                password: token,
                remote_insecure: true,
                force: true
              )
              PlaatFm::Shared::Cloudfs.up(name)
            end
          rescue StandardError => e
            Log.warning("CloudFS mount for #{account.username}: #{e.class}: #{e.message}")
          end
        end

        def reap_orphans
          keep = @app.account_manager.accounts.map { |account| mount_name(account) }

          Thread.new do
            PlaatFm::Shared::Cloudfs.mounts.each do |mount|
              if mount[:name].start_with?(MOUNT_PREFIX) && !keep.include?(mount[:name])
                reap(mount[:name])
              end
            end
          rescue StandardError => e
            Log.warning("Could not list cloudfs mounts: #{e.class}: #{e.message}")
          end
        end

        def reap(name)
          PlaatFm::Shared::Cloudfs.down(name)
        rescue StandardError => e
          Log.warning("Could not stop the orphaned cloudfs mount #{name}: #{e.class}: #{e.message}")
        ensure
          begin
            PlaatFm::Shared::Cloudfs.remove(name)
            Log.info("Reaped the orphaned cloudfs mount #{name}")
          rescue StandardError => e
            Log.warning("Could not remove the orphaned cloudfs mount #{name}: #{e.class}: #{e.message}")
          end
        end

        def watch_mounts
          unless @mounts.empty?
            GLib::Timeout.add_seconds(POLL_SECONDS) do
              refresh_status
              true
            end
          end
        end

        def refresh_status
          if @polling
            nil
          else
            @polling = true
            @mounts.to_a.then do |pairs|
              Thread.new do
                pairs.map { |row, name| [row, status_for(name)] }.then do |statuses|
                  GLib::Idle.add do
                    statuses.each { |row, status| row.set_status(status) }
                    @polling = false
                    false
                  end
                end
              rescue StandardError => e
                Log.warning("Could not read the cloudfs status: #{e.class}: #{e.message}")
                @polling = false
              end
            end
          end
        end

        def status_for(name)
          if PlaatFm::Shared::Cloudfs.running?(name)
            if transferring?(name)
              ::CloudProviders::AccountStatus::SYNCING
            else
              ::CloudProviders::AccountStatus::IDLE
            end
          else
            ::CloudProviders::AccountStatus::ERROR
          end
        end

        def transferring?(name)
          [
            PlaatFm::Shared::Cloudfs.downloads(name),
            PlaatFm::Shared::Cloudfs.uploads(name)
          ].any? { |response| !Array(response["data"]).empty? }
        rescue StandardError
          false
        end

        def mount_name(account) = "#{MOUNT_PREFIX}#{account.id}"

        def remote_url(account)
          base = account.server_url.to_s.sub(%r{/+\z}, "")
          "#{base}/remote.php/dav/files/#{account.username}/"
        end
    end
  end
end
