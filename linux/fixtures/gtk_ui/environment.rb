# frozen_string_literal: true

require "tmpdir"
require "fileutils"

module GtkUi
  module Environment
    module_function

    ENV_KEYS = %w[
      DISPLAY
      WAYLAND_DISPLAY
      AT_SPI_BUS_ADDRESS
      DBUS_SESSION_BUS_ADDRESS
      XDG_CONFIG_HOME
      XDG_DATA_HOME
      XDG_CACHE_HOME
      XDG_RUNTIME_DIR
      XDG_DATA_DIRS
      GSETTINGS_SCHEMA_DIR
      GSETTINGS_BACKEND
      GDK_BACKEND
      GTK_A11Y
      NO_AT_BRIDGE
    ].freeze

    def with_isolated
      Dir.mktmpdir("plaat-fm-gtk-ui") do |root|
        config_home = File.join(root, "config")
        data_home = File.join(root, "data")
        cache_home = File.join(root, "cache")
        runtime_dir = File.join(root, "runtime")
        schema_root = File.join(root, "share")
        schema_dir = File.join(schema_root, "glib-2.0", "schemas")

        FileUtils.mkdir_p([config_home, data_home, cache_home, runtime_dir, schema_dir])
        File.chmod(0o700, runtime_dir)

        old_env = ENV_KEYS.to_h { |key| [key, ENV[key]] }

        begin
          apply!(old_env, config_home:, data_home:, cache_home:, runtime_dir:, schema_root:, schema_dir:)
          yield root
        ensure
          restore!(old_env)
        end
      end
    end

    def apply!(old_env, config_home:, data_home:, cache_home:, runtime_dir:, schema_root:, schema_dir:)
      # Isolate from the user's compositor/session and force an X11 backend (xvfb-run provides DISPLAY).
      ENV.delete("WAYLAND_DISPLAY")
      ENV.delete("AT_SPI_BUS_ADDRESS")
      ENV["GDK_BACKEND"]       = "x11"
      ENV["GTK_A11Y"]          = "none"
      ENV["NO_AT_BRIDGE"]      = "1"
      ENV["GSETTINGS_BACKEND"] = "keyfile"

      ENV["XDG_CONFIG_HOME"] = config_home
      ENV["XDG_DATA_HOME"]   = data_home
      ENV["XDG_CACHE_HOME"]  = cache_home
      ENV["XDG_RUNTIME_DIR"] = runtime_dir

      link_session_bus(runtime_dir, old_env["XDG_RUNTIME_DIR"])
      install_project_schemas(schema_dir)

      ENV["XDG_DATA_DIRS"] = [schema_root, old_env["XDG_DATA_DIRS"]].compact.reject(&:empty?).join(File::PATH_SEPARATOR)
      ENV.delete("GSETTINGS_SCHEMA_DIR")
    end

    def restore!(old_env)
      old_env.each do |key, value|
        if value.nil?
          ENV.delete(key)
        else
          ENV[key] = value
        end
      end
    end

    def link_session_bus(runtime_dir, original_runtime_dir)
      source = find_session_bus(original_runtime_dir)
      if source
        target = File.join(runtime_dir, "bus")
        begin
          File.symlink(source, target)
        rescue Errno::EEXIST
          # already linked
        end
      end
    end

    def find_session_bus(original_runtime_dir)
      candidates = []
      if original_runtime_dir && !original_runtime_dir.empty?
        candidates << File.join(original_runtime_dir, "bus")
      end
      candidates << File.join("/run/user", Process.uid.to_s, "bus")

      if (address = ENV["DBUS_SESSION_BUS_ADDRESS"])
        # unix:path=/run/user/1000/bus
        if address =~ /unix:path=([^,]+)/
          candidates << Regexp.last_match(1)
        end
      end

      candidates.find { |path| path && File.exist?(path) }
    end

    def install_project_schemas(schema_dir)
      project_root = File.expand_path("../..", __dir__)
      source_dir = File.join(project_root, "data", "glib-2.0", "schemas")
      if Dir.exist?(source_dir)
        Dir.glob(File.join(source_dir, "*.gschema.xml")).each do |path|
          FileUtils.cp(path, File.join(schema_dir, File.basename(path)))
        end
      end

      command = ENV["GLIB_COMPILE_SCHEMAS"]
      if command.nil? || command.empty?
        command = "glib-compile-schemas"
      end
      unless system(command, schema_dir)
        raise _("Failed to compile GSettings schemas in %{schema_dir} with %{command}") % { schema_dir: schema_dir, command: command }
      end
    end
  end
end
