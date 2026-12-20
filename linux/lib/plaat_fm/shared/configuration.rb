#!/usr/bin/env ruby
#
# configuration.rb
# Copyright (C) 2026 nathan <nathan@elitedesk>
#
# Distributed under terms of the MIT license.
#

require_relative "../../../core_ext/kernel"

module PlaatFm
  module Shared
    class Configuration < GLib::Object
      SCHEMA_ID = "fm.plaat.app"
      SCHEMA_PATH = "/fm/plaat/app/"
      STATE_DIR = File.join(ENV.fetch("XDG_STATE_HOME", File.join(Dir.home, ".local", "state")), "fm.plaat.app")

      class << self
        attr_reader :settings_definitions

        def setting(name, type, key: name.to_s.tr("_", "-"), default: nil, summary: nil, description: nil, variant_type: nil)
          @settings_definitions ||= {}
          @settings_definitions[name] = {
            name: name,
            type: type,
            key: key,
            default: default,
            summary: summary,
            description: description,
            variant_type: variant_type
          }

          case type
          when :boolean
            define_method(name) { settings.get_boolean(key) }
            define_method(:"#{name}=") { |value| settings.set_boolean(key, !!value) }
          when :string
            define_method(name) { settings.get_string(key) }
            define_method(:"#{name}=") { |value| settings.set_string(key, value.to_s) }
          when :int
            define_method(name) { settings.get_int(key) }
            define_method(:"#{name}=") { |value| settings.set_int(key, value.to_i) }
          when :uint
            define_method(name) { settings.get_uint(key) }
            define_method(:"#{name}=") { |value| settings.set_uint(key, value.to_i) }
          when :double
            define_method(name) { settings.get_double(key) }
            define_method(:"#{name}=") { |value| settings.set_double(key, value.to_f) }
          when :strv
            define_method(name) { settings.get_strv(key) }
            define_method(:"#{name}=") { |value| settings.set_strv(key, Array(value).map(&:to_s)) }
          when :value
            define_method(name) { settings.get_value(key) }
            define_method(:"#{name}=") do |value|
              if value.is_a?(GLib::Variant)
                settings.set_value_raw(key, value)
              else
                settings.set_value(key, value)
              end
            end
          else
            raise ArgumentError, _("Unsupported setting type: %{type}") % { type: type }
          end
        end

        def setting_key(name)
          settings_definitions.fetch(name).fetch(:key)
        end

        def schema_filename
          "#{SCHEMA_ID}.gschema.xml"
        end

        def gschema_xml
          require "rexml/document"

          doc = REXML::Document.new.tap do |doc|
            doc << REXML::XMLDecl.new("1.0", "UTF-8")
          end

          schemalist = doc.add_element("schemalist")
          schema = schemalist.add_element("schema", "id" => SCHEMA_ID, "path" => SCHEMA_PATH)

          (settings_definitions || {}).each_value do |definition|
            key = schema.add_element(
              "key",
              "name" => definition[:key],
              "type" => gvariant_type(definition)
            )

            default = key.add_element("default").tap do |default|
              default.text = gvariant_default(definition[:type], definition[:default])
            end

            if definition[:summary]
              summary = key.add_element("summary").tap do |summary|
                summary.text = definition[:summary]
              end
            end

            if definition[:description]
              description = key.add_element("description").tap do |description|
                description.text = definition[:description]
              end
            end
          end

          formatter = REXML::Formatters::Pretty.new(2).tap do |formatter|
            formatter.compact = true
          end
          output = +""
          formatter.write(doc, output)
          unless output.end_with?("\n")
            output << "\n"
          end
          output
        end

        def ensure_schema!(schema_dir)
          if schema_dir.nil? || schema_dir.empty?
            nil
          else
            schema_path = File.join(schema_dir, schema_filename)
            compiled_path = File.join(schema_dir, "gschemas.compiled")
            xml = gschema_xml

            schema_changed = !File.exist?(schema_path) || File.read(schema_path) != xml
            if schema_changed
              require "fileutils"
              FileUtils.mkdir_p(schema_dir)
              File.write(schema_path, xml)
            end

            if schema_changed || !File.exist?(compiled_path)
              compile_schema(schema_dir)
            end
          end
        end

        private

          def gvariant_type(definition)
            if definition.is_a?(Hash)
              type = definition[:type]
            else
              type = definition
            end
            case type
            when :boolean then "b"
            when :string  then "s"
            when :int     then "i"
            when :uint    then "u"
            when :double  then "d"
            when :strv    then "as"
            when :value
              if definition.is_a?(Hash) && definition[:variant_type]
                definition[:variant_type]
              else
                "*"
              end
            else
              raise ArgumentError, _("Unsupported setting type: %{type}") % { type: type }
            end
          end

          def gvariant_default(type, value)
            case type
            when :boolean
              if value
                "true"
              else
                "false"
              end
            when :string
              gvariant_string(value.to_s)
            when :int, :uint
              value.to_i.to_s
            when :double
              value.to_f.to_s
            when :strv
              items = Array(value).map { |item| gvariant_string(item.to_s) }

              if items.empty?
                "@as []"
              else
                "[#{items.join(', ')}]"
              end
            when :value
              value.to_s
            else
              raise ArgumentError, _("Unsupported setting type: %{type}") % { type: type }
            end
          end

          def gvariant_string(value)
            escaped = value.to_s.gsub("\\", "\\\\").gsub("'", "\\'")
            "'#{escaped}'"
          end

          def compile_schema(schema_dir)
            command = ENV["GLIB_COMPILE_SCHEMAS"]
            if command.nil? || command.empty?
              command = "glib-compile-schemas"
            end

            ok = system(command, schema_dir)
            if ok
              nil
            else
              raise _("Failed to compile GSettings schemas in %{schema_dir} with %{command}") % { schema_dir: schema_dir, command: command }
            end
          end
      end

      setting :run_in_background, :boolean,
              default: false,
              summary: "Run in background",
              description: "Keep running in the background when windows are closed."

      setting :server_url, :string,
              default: "",
              summary: "Server URL",
              description: "Last used OpenCloud server URL."

      setting :username, :string,
              default: "",
              summary: "Username",
              description: "Authenticated account username."

      setting :maximized, :boolean,
              default: false,
              summary: "Whether the window should be maximized",
              description: "Whether the window should be maximized by default."

      setting :initial_size, :value,
              key: "initial-size",
              default: "(800, 600)",
              variant_type: "(ii)",
              summary: "Initial size of the window",
              description: "A tuple containing the initial width and height of the app window."

      setting :trusted_certificates_path, :string,
              key: "trusted-certificates-path",
              default: "",
              summary: "Trusted certificates path",
              description: "Path to a certificate file, or to a directory of certificate files, trusted in addition to the system trust store. Each certificate is trusted for the hosts it names."


      attr_reader :application
      def self.install(schema_dir)
        if schema_dir.nil? || schema_dir.empty?
          raise _("schema_dir is nil... can't install configuration...")
        else
          GLib.setenv("GSETTINGS_SCHEMA_DIR", schema_dir, true)
        end
      end


      def initialize(application)
        super()
        @application = application

        schema_dir = ENV["GSETTINGS_SCHEMA_DIR"]
        is_installed = schema_dir.nil? || schema_dir.empty?

        unless is_installed
          self.class.ensure_schema!(schema_dir)
          self.class.install(schema_dir)
        end
      end

      def settings        = @settings        ||= Gio::Settings.new(@application.class::SCHEMA_ID)
      def gnome_interface = @gnome_interface ||= Gio::Settings.new("org.gnome.desktop.interface")

    end
  end
end

