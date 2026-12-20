# frozen_string_literal: true

require "securerandom"

module Wopi
  module App
    # The contents a new file starts with.
    #
    # The three files under `templates/` are the modeler's own
    # (client/src/app/tabs/{bpmn,dmn,form}), placeholders and all, so a diagram this client
    # creates opens in the desktop modeler as one it created itself would. This is
    # TabsProvider#_getInitialFileContents: replaceIds, then the versions, the exporter and the
    # history time to live.
    #
    # It is reached two ways -- the `editnew` action, and any action on a file the host created
    # as an empty placeholder, which is what OpenCloud's "New" menu does.
    module Templates
      DIRECTORY = File.expand_path("templates", __dir__)

      # `{{ ID }}`, or `{{ ID:process }}` where two places need the same one. @bpmn-io/replace-ids
      # upstream.
      PLACEHOLDER = /\{\{\s*ID(?::([\w-]+))?\s*\}\}/

      # What the exporter attribute says wrote the file. Not the modeler's name: a diagram that
      # came back through a WOPI host was written here, and saying otherwise would misattribute
      # whatever this client got wrong.
      EXPORTER_NAME = "Operaton Modeler (WOPI)"

      EXPORTER_VERSION = ENV.fetch("MODELER_VERSION", "0.1.0")

      # Engines.js's `latestStable` for the Operaton profile, which is what the modeler stamps a
      # new diagram with.
      OPERATON_VERSION = ENV.fetch("OPERATON_VERSION", "2.1.0")

      # Flags.js's DEFAULT_HTTL, in days. A process without one is rejected by the engine's own
      # linter, so a template that left it out would produce a diagram that cannot deploy.
      DEFAULT_HTTL = ENV.fetch("DEFAULT_HTTL", "30")

      # @parameter kind [String] "bpmn", "dmn" or "form".
      # @returns [String, nil] the file to start from, with its placeholders filled in.
      def self.for(kind)
        path = File.join(DIRECTORY, "diagram.#{kind}")

        if File.file?(path)
          fill(File.read(path))
        end
      end

      # @parameter contents [String] a template.
      # @returns [String] it, ready to be written.
      def self.fill(contents)
        identifiers = {}

        replace_ids(contents, identifiers)
          .sub("{{ EXPORTER_NAME }}", EXPORTER_NAME)
          .sub("{{ EXPORTER_VERSION }}", EXPORTER_VERSION)
          .sub("{{ OPERATON_VERSION }}", OPERATON_VERSION)
          .sub("{{ DEFAULT_HTTL }}", DEFAULT_HTTL)
      end

      # @parameter contents [String] a template.
      # @parameter identifiers [Hash] named placeholder => the id it was given.
      # @returns [String] it, with every `{{ ID }}` replaced.
      def self.replace_ids(contents, identifiers)
        contents.gsub(PLACEHOLDER) do
          name = Regexp.last_match(1)

          if name.nil?
            identifier
          else
            identifiers[name] ||= identifier
          end
        end
      end

      # An XML NCName, which may not start with a digit -- the ids the modeler generates have the
      # same shape for the same reason.
      #
      # @returns [String] a fresh identifier.
      def self.identifier
        "#{("a".."z").to_a.sample}#{SecureRandom.hex(3)}"
      end
    end
  end
end
