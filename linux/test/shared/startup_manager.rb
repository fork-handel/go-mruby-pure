# frozen_string_literal: true

require "tmpdir"
require "fileutils"

require "glib2"
require "gio2"

require_relative "../../lib/plaat_fm/shared/configuration"
require_relative "../../lib/plaat_fm/shared/startup_manager"

module Log
  module_function

  def warning(_message); end
  def error(_message); end
  def debug(_message); end
end

class FakeSettings
  def initialize
    @callbacks = {}
  end

  def signal_connect(signal, &block)
    @callbacks[signal] = block
  end

  def trigger(signal, *args)
    @callbacks[signal]&.call(*args)
  end
end

class FakeConfig
  attr_accessor :run_in_background

  def self.setting_key(name)
    PlaatFm::Shared::Configuration.setting_key(name)
  end

  def initialize
    @run_in_background = false
  end

  def settings = @settings ||= FakeSettings.new
end

class FakeApp

  def initialize(desktop_dir:, flatpak: false)
    @desktop_dir = desktop_dir
    @flatpak = flatpak
  end
  def config = @config ||= FakeConfig.new


  def application_id
    "fm.plaat.app"
  end

  def desktop_directory
    Gio::File.new_for_path(@desktop_dir)
  end

  def is_flatpak_sandboxed
    @flatpak
  end

  def background_commandline
    ["plaat-fm", "--gapplication-service"]
  end
end

describe PlaatFm::Shared::StartupManager do
  around do |&block|
    Dir.mktmpdir("plaat-fm-startup-manager") do |dir|
      @tmpdir = dir
      @desktop_dir = File.join(dir, "applications")
      @config_home = File.join(dir, "config")
      FileUtils.mkdir_p(@desktop_dir)
      FileUtils.mkdir_p(@config_home)

      old_xdg = ENV["XDG_CONFIG_HOME"]
      ENV["XDG_CONFIG_HOME"] = @config_home
      GLib.setenv("XDG_CONFIG_HOME", @config_home, true)

      begin
        block.call
      ensure
        if old_xdg
          ENV["XDG_CONFIG_HOME"] = old_xdg
          GLib.setenv("XDG_CONFIG_HOME", old_xdg, true)
        else
          ENV.delete("XDG_CONFIG_HOME")
          GLib.setenv("XDG_CONFIG_HOME", "", true)
        end
      end
    end
  end

  def installed_desktop_path
    File.join(@desktop_dir, PlaatFm::Shared::StartupManager::AUTOSTART_DESKTOP_FILE)
  end

  def startup_desktop_path
    File.join(
      @config_home,
      PlaatFm::Shared::StartupManager::AUTOSTART_FOLDER,
      PlaatFm::Shared::StartupManager::AUTOSTART_DESKTOP_FILE
    )
  end

  it "installs the startup desktop file when requested" do
    File.write(installed_desktop_path, "[Desktop Entry]\nName=PlaatFM\n")
    app = FakeApp.new(desktop_dir: @desktop_dir)
    manager = PlaatFm::Shared::StartupManager.new(app).tap do |manager|
      manager.setup(true)
    end

    expect(File.exist?(startup_desktop_path)).to be == true
    expect(File.read(startup_desktop_path)).to be == "[Desktop Entry]\nName=PlaatFM\n"
  end

  it "does not overwrite an existing startup desktop file" do
    File.write(installed_desktop_path, "[Desktop Entry]\nName=Installed\n")
    FileUtils.mkdir_p(File.dirname(startup_desktop_path))
    File.write(startup_desktop_path, "[Desktop Entry]\nName=Existing\n")
    app = FakeApp.new(desktop_dir: @desktop_dir)
    manager = PlaatFm::Shared::StartupManager.new(app).tap do |manager|
      manager.install
    end

    expect(File.read(startup_desktop_path)).to be == "[Desktop Entry]\nName=Existing\n"
  end

  it "removes the startup desktop file when disabled" do
    FileUtils.mkdir_p(File.dirname(startup_desktop_path))
    File.write(startup_desktop_path, "[Desktop Entry]\nName=PlaatFM\n")
    app = FakeApp.new(desktop_dir: @desktop_dir)
    manager = PlaatFm::Shared::StartupManager.new(app).tap do |manager|
      manager.setup(false)
    end

    expect(File.exist?(startup_desktop_path)).to be == false
  end

  it "ignores missing startup files on uninstall" do
    app = FakeApp.new(desktop_dir: @desktop_dir)
    manager = PlaatFm::Shared::StartupManager.new(app)

    expect do
      manager.uninstall
    end.not.to raise_exception
  end

  it "responds to settings changes by installing or uninstalling outside flatpak" do
    File.write(installed_desktop_path, "[Desktop Entry]\nName=PlaatFM\n")
    app = FakeApp.new(desktop_dir: @desktop_dir)
    PlaatFm::Shared::StartupManager.new(app)

    run_in_background_key = PlaatFm::Shared::Configuration.setting_key(:run_in_background)

    app.config.run_in_background = true
    app.config.settings.trigger(
      "changed::#{run_in_background_key}",
      app.config.settings,
      run_in_background_key
    )
    expect(File.exist?(startup_desktop_path)).to be == true

    app.config.run_in_background = false
    app.config.settings.trigger(
      "changed::#{run_in_background_key}",
      app.config.settings,
      run_in_background_key
    )
    expect(File.exist?(startup_desktop_path)).to be == false
  end

  it "syncs the startup desktop file on initialization" do
    File.write(installed_desktop_path, "[Desktop Entry]\nName=PlaatFM\n")
    app = FakeApp.new(desktop_dir: @desktop_dir)
    app.config.run_in_background = true

    PlaatFm::Shared::StartupManager.new(app)

    expect(File.exist?(startup_desktop_path)).to be == true
  end
end
