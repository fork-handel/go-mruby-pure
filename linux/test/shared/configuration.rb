# frozen_string_literal: true

require "glib2"
require "gio2"

require_relative "../../lib/plaat_fm/shared/configuration"

class FakeGioSettings
  attr_reader :values
  attr_reader :writes

  def initialize(values = {})
    @values = values
    @writes = []
  end

  def get_boolean(key)
    @values[key]
  end

  def set_boolean(key, value)
    @writes << [:set_boolean, key, value]
    @values[key] = value
  end

  def get_string(key)
    @values[key]
  end

  def set_string(key, value)
    @writes << [:set_string, key, value]
    @values[key] = value
  end

  def get_int(key)
    @values[key]
  end

  def set_int(key, value)
    @writes << [:set_int, key, value]
    @values[key] = value
  end

  def get_uint(key)
    @values[key]
  end

  def set_uint(key, value)
    @writes << [:set_uint, key, value]
    @values[key] = value
  end

  def get_double(key)
    @values[key]
  end

  def set_double(key, value)
    @writes << [:set_double, key, value]
    @values[key] = value
  end

  def get_strv(key)
    @values[key]
  end

  def set_strv(key, value)
    @writes << [:set_strv, key, value]
    @values[key] = value
  end

  def get_value(key)
    @values[key]
  end

  def set_value(key, value)
    @writes << [:set_value, key, value]
    @values[key] = value
  end
end

describe PlaatFm::Shared::Configuration do
  it "exposes schema metadata" do
    expect(PlaatFm::Shared::Configuration::SCHEMA_ID).to be == "fm.plaat.app"
    expect(PlaatFm::Shared::Configuration::SCHEMA_PATH).to be == "/fm/plaat/app/"
  end

  it "ships a schema matching the settings it declares" do
    committed = File.join(
      __dir__, "../../data/glib-2.0/schemas",
      PlaatFm::Shared::Configuration.schema_filename
    )

    expect(File.exist?(committed)).to be == true
    expect(File.read(committed)).to be == PlaatFm::Shared::Configuration.gschema_xml
  end

  it "derives setting keys from symbols without constants" do
    expect(PlaatFm::Shared::Configuration.setting_key(:run_in_background)).to be == "run-in-background"
    expect(PlaatFm::Shared::Configuration.setting_key(:maximized)).to be == "maximized"
    expect(PlaatFm::Shared::Configuration.setting_key(:initial_size)).to be == "initial-size"
  end

  it "stores setting definitions with metadata" do
    definition = PlaatFm::Shared::Configuration.settings_definitions[:run_in_background]

    expect(definition[:name]).to be == :run_in_background
    expect(definition[:type]).to be == :boolean
    expect(definition[:key]).to be == "run-in-background"
    expect(definition[:default]).to be == false
    expect(definition[:summary]).to be == "Run in background"
    expect(definition[:description]).to be == "Keep running in the background when windows are closed."

    maximized = PlaatFm::Shared::Configuration.settings_definitions[:maximized]

    expect(maximized[:name]).to be == :maximized
    expect(maximized[:type]).to be == :boolean
    expect(maximized[:key]).to be == "maximized"
    expect(maximized[:default]).to be == false
    expect(maximized[:summary]).to be == "Whether the window should be maximized"
    expect(maximized[:description]).to be == "Whether the window should be maximized by default."

    initial_size = PlaatFm::Shared::Configuration.settings_definitions[:initial_size]

    expect(initial_size[:name]).to be == :initial_size
    expect(initial_size[:type]).to be == :value
    expect(initial_size[:key]).to be == "initial-size"
    expect(initial_size[:default]).to be == "(800, 600)"
    expect(initial_size[:summary]).to be == "Initial size of the window"
    expect(initial_size[:description]).to be == "A tuple containing the initial width and height of the app window."
  end

  it "defines settings-backed getters and setters" do
    settings = FakeGioSettings.new("run-in-background" => true)
    config = PlaatFm::Shared::Configuration.allocate.tap do |config|
      config.instance_variable_set(:@settings, settings)
    end

    expect(config.run_in_background).to be == true

    config.run_in_background = false

    expect(settings.writes).to be == [[:set_boolean, "run-in-background", false]]
    expect(config.run_in_background).to be == false
  end

  it "defines accessors for declared setting types with derived keys" do
    test_class = Class.new(PlaatFm::Shared::Configuration) do
      setting :window_title, :string, default: "PlaatFM"
      setting :retry_count, :int, default: 3
      setting :scale_factor, :double, default: 1.0
      setting :recent_files, :strv, default: []
    end

    expect(test_class.setting_key(:window_title)).to be == "window-title"
    expect(test_class.setting_key(:retry_count)).to be == "retry-count"
    expect(test_class.setting_key(:scale_factor)).to be == "scale-factor"
    expect(test_class.setting_key(:recent_files)).to be == "recent-files"

    settings = FakeGioSettings.new(
      "window-title" => "Hello",
      "retry-count" => 2,
      "scale-factor" => 1.5,
      "recent-files" => ["a"]
    )
    config = test_class.allocate.tap do |config|
      config.instance_variable_set(:@settings, settings)
    end

    expect(config.window_title).to be == "Hello"
    expect(config.retry_count).to be == 2
    expect(config.scale_factor).to be == 1.5
    expect(config.recent_files).to be == ["a"]

    config.window_title = "World"
    config.retry_count = 5
    config.scale_factor = 2.0
    config.recent_files = ["x", "y"]

    expect(settings.writes).to be == [
      [:set_string, "window-title", "World"],
      [:set_int, "retry-count", 5],
      [:set_double, "scale-factor", 2.0],
      [:set_strv, "recent-files", ["x", "y"]]
    ]
  end
end
