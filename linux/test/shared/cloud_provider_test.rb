# frozen_string_literal: true

require "fileutils"
require "glib2"
require "gio2"
require "libcloudproviders"
require_relative "../../lib/plaat_fm/shared/configuration"
require_relative "../../lib/plaat_fm/shared/cloudfs"
require_relative "../../lib/plaat_fm/shared/log"

# Load CloudProvider after its heavy GIR dependencies so the file can be required in isolation.
require_relative "../../lib/plaat_fm/shared/cloud_provider"

describe PlaatFm::Shared::CloudProvider do
  let(:account) { Struct.new(:id, :username, :server_url).new("abc-123", "alice", "https://cloud.example/") }
  let(:provider) { PlaatFm::Shared::CloudProvider.allocate }

  with "#mount_name" do
    it "includes the account id" do
      expect(provider.send(:mount_name, account)).to be == "plaat-fm-abc-123"
    end
  end

  with "#remote_url" do
    it "builds a webdav files url" do
      expect(provider.send(:remote_url, account)).to be == "https://cloud.example/remote.php/dav/files/alice/"
    end

    it "strips trailing slashes from the server url" do
      account.server_url = "https://cloud.example///"
      expect(provider.send(:remote_url, account)).to be == "https://cloud.example/remote.php/dav/files/alice/"
    end
  end

  with "#ensure_mount" do
    let(:app) do
      token = "secret-token"
      Object.new.tap do |app|
        account_manager = Object.new.tap do |account_manager|
          account_manager.define_singleton_method(:token) { |_account| token }
        end
        app.define_singleton_method(:account_manager) { account_manager }
      end
    end

    it "adds and starts a mount cloudfs does not know" do
      calls = []
      mock(Thread).replace(:new) { |&block| block.call }
      mock(FileUtils).replace(:mkdir_p) { |path| calls << [:mkdir_p, path] }
      mock(PlaatFm::Shared::Cloudfs).replace(:running?) { |_name| false }
      mock(PlaatFm::Shared::Cloudfs).replace(:configured?) { |_name| false }
      mock(PlaatFm::Shared::Cloudfs).replace(:add) { |**kwargs| calls << [:add, kwargs] }
      mock(PlaatFm::Shared::Cloudfs).replace(:up) { |name| calls << [:up, name] }

      provider.instance_variable_set(:@app, app)
      provider.send(:ensure_mount, account, "/mnt/point")

      root = File.join(PlaatFm::Shared::Configuration::STATE_DIR, "cloudfs", "plaat-fm-abc-123", "root")
      expect(calls).to be == [
        [:mkdir_p, root],
        [:mkdir_p, "/mnt/point"],
        [:add, {
          name: "plaat-fm-abc-123",
          root: root,
          mountpoint: "/mnt/point",
          remote: "https://cloud.example/remote.php/dav/files/alice/",
          remote_user: "alice",
          password: "secret-token",
          force: true
        }],
        [:up, "plaat-fm-abc-123"]
      ]
    end

    it "adopts a mount that is already running rather than adding it again" do
      calls = []
      mock(Thread).replace(:new) { |&block| block.call }
      mock(FileUtils).replace(:mkdir_p) { true }
      mock(PlaatFm::Shared::Cloudfs).replace(:running?) { |_name| true }
      mock(PlaatFm::Shared::Cloudfs).replace(:add) { |**kwargs| calls << [:add, kwargs] }
      mock(PlaatFm::Shared::Cloudfs).replace(:up) { |name| calls << [:up, name] }
      mock(PlaatFm::Shared::Cloudfs).replace(:auth_set) { |**kwargs| calls << [:auth_set, kwargs] }

      provider.instance_variable_set(:@app, app)
      provider.send(:ensure_mount, account, "/mnt/point")

      expect(calls).to be == []
    end

    it "refreshes the credentials and starts a configured mount that is down" do
      calls = []
      mock(Thread).replace(:new) { |&block| block.call }
      mock(FileUtils).replace(:mkdir_p) { true }
      mock(PlaatFm::Shared::Cloudfs).replace(:running?) { |_name| false }
      mock(PlaatFm::Shared::Cloudfs).replace(:configured?) { |_name| true }
      mock(PlaatFm::Shared::Cloudfs).replace(:add) { |**kwargs| calls << [:add, kwargs] }
      mock(PlaatFm::Shared::Cloudfs).replace(:auth_set) { |**kwargs| calls << [:auth_set, kwargs] }
      mock(PlaatFm::Shared::Cloudfs).replace(:up) { |name| calls << [:up, name] }

      provider.instance_variable_set(:@app, app)
      provider.send(:ensure_mount, account, "/mnt/point")

      expect(calls).to be == [
        [:auth_set, { name: "plaat-fm-abc-123", username: "alice", password: "secret-token" }],
        [:up, "plaat-fm-abc-123"]
      ]
    end

    it "skips mounting when token is empty" do
      calls = []
      empty_app = Object.new
      account_manager = Object.new.tap do |account_manager|
        account_manager.define_singleton_method(:token) { |_account| "" }
      end
      empty_app.define_singleton_method(:account_manager) { account_manager }

      mock(Thread).replace(:new) { |&block| block.call }
      mock(PlaatFm::Shared::Cloudfs).replace(:add) { |**kwargs| calls << [:add, kwargs] }
      mock(PlaatFm::Shared::Cloudfs).replace(:up) { |name| calls << [:up, name] }

      provider.instance_variable_set(:@app, empty_app)
      provider.send(:ensure_mount, account, "/mnt/point")

      expect(calls).to be == []
    end

    it "logs failures without raising" do
      warnings = []
      mock(Thread).replace(:new) { |&block| block.call }
      mock(FileUtils).replace(:mkdir_p) { true }
      mock(PlaatFm::Shared::Cloudfs).replace(:add) { raise PlaatFm::Shared::Cloudfs::Error, _("boom") }
      mock(Log).replace(:warning) { |message| warnings << message }

      provider.instance_variable_set(:@app, app)

      expect { provider.send(:ensure_mount, account, "/mnt/point") }.not.to raise_exception
      expect(warnings.length).to be == 1
      expect(warnings.first).to be(:include?, "CloudFS mount for alice")
      expect(warnings.first).to be(:include?, "boom")
    end
  end

  with "#reap_orphans" do
    let(:app) do
      accounts = [account]
      Object.new.tap do |app|
        account_manager = Object.new.tap do |account_manager|
          account_manager.define_singleton_method(:accounts) { accounts }
        end
        app.define_singleton_method(:account_manager) { account_manager }
      end
    end

    it "stops and removes plaat.fm mounts no account owns" do
      calls = []
      mock(Thread).replace(:new) { |&block| block.call }
      mock(Log).replace(:info) { true }
      mock(PlaatFm::Shared::Cloudfs).replace(:mounts) do
        [
          { name: "plaat-fm-abc-123", status: "running" },
          { name: "plaat-fm-gone-456", status: "running" },
          { name: "someone-elses-mount", status: "running" }
        ]
      end
      mock(PlaatFm::Shared::Cloudfs).replace(:down) { |name| calls << [:down, name] }
      mock(PlaatFm::Shared::Cloudfs).replace(:remove) { |name| calls << [:remove, name] }

      provider.instance_variable_set(:@app, app)
      provider.send(:reap_orphans)

      expect(calls).to be == [[:down, "plaat-fm-gone-456"], [:remove, "plaat-fm-gone-456"]]
    end
  end

  with "#status_for" do
    it "reports a mount that is not running as an error" do
      mock(PlaatFm::Shared::Cloudfs).replace(:running?) { |_name| false }

      expect(provider.send(:status_for, "plaat-fm-abc-123")).to be == ::CloudProviders::AccountStatus::ERROR
    end

    it "reports a running mount with no transfers as idle" do
      mock(PlaatFm::Shared::Cloudfs).replace(:running?) { |_name| true }
      mock(PlaatFm::Shared::Cloudfs).replace(:downloads) { |_name| { "data" => [] } }
      mock(PlaatFm::Shared::Cloudfs).replace(:uploads) { |_name| { "data" => [] } }

      expect(provider.send(:status_for, "plaat-fm-abc-123")).to be == ::CloudProviders::AccountStatus::IDLE
    end

    it "reports a running mount with a transfer in flight as syncing" do
      mock(PlaatFm::Shared::Cloudfs).replace(:running?) { |_name| true }
      mock(PlaatFm::Shared::Cloudfs).replace(:downloads) { |_name| { "data" => [] } }
      mock(PlaatFm::Shared::Cloudfs).replace(:uploads) { |_name| { "data" => [{ "id" => "1" }] } }

      expect(provider.send(:status_for, "plaat-fm-abc-123")).to be == ::CloudProviders::AccountStatus::SYNCING
    end

    it "treats an unreachable control socket as no transfers" do
      mock(PlaatFm::Shared::Cloudfs).replace(:running?) { |_name| true }
      mock(PlaatFm::Shared::Cloudfs).replace(:downloads) { |_name| raise PlaatFm::Shared::Cloudfs::Error, _("no socket") }

      expect(provider.send(:status_for, "plaat-fm-abc-123")).to be == ::CloudProviders::AccountStatus::IDLE
    end
  end
end
