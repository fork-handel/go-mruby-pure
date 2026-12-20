# frozen_string_literal: true

require "json"

module Wopi
  module App
    # Which editor a file gets.
    #
    # A port of the modeler's client/src/app/util/parseDiagramType.js: the root `definitions`
    # element's namespace decides, not the extension, which is how one `.xml` can be a process
    # and the next a decision. A form is JSON and has no namespace, so it is recognised by its
    # root type and component list instead -- the modeler's form provider goes by extension
    # alone, and this is the shape check it could have made.
    module Diagram
      # Namespace prefix => the editor that opens it, as parseDiagramType's TYPES spells them.
      NAMESPACES = {
        "bpmn" => ["http://www.omg.org/spec/BPMN"],
        "dmn" => ["http://www.omg.org/spec/DMN", "https://www.omg.org/spec/DMN"]
      }.freeze

      # The first element of the document, with its attributes, however it is prefixed.
      FIRST_TAG = /<\s*(?:([\w.-]+):)?([\w.-]+)((?:\s+[^<>]*?)?)\/?>/m

      # One attribute of that element.
      ATTRIBUTE = /([\w:.-]+)\s*=\s*"([^"]*)"|([\w:.-]+)\s*=\s*'([^']*)'/

      # form-js's root element type, which every schema it writes carries.
      FORM_ROOT = "default"

      # @parameter contents [String] the file as the server returned it.
      # @returns [String, nil] "bpmn", "dmn", "form", or nil when nothing recognises it.
      def self.kind_of(contents)
        text = contents.to_s

        if form?(text)
          "form"
        else
          from_namespace(root_namespace(text))
        end
      end

      # A form-js schema is a JSON object with a root type of `default` and a component list.
      # Both are checked, because `.form` is not the only JSON a drive holds and an editor
      # handed arbitrary JSON reports a confusing failure rather than an honest one.
      #
      # @parameter contents [String] the file.
      # @returns [Boolean] whether it is a form-js schema.
      def self.form?(contents)
        parsed = JSON.parse(contents)

        parsed.is_a?(Hash) && parsed["type"] == FORM_ROOT && parsed["components"].is_a?(Array)
      rescue JSON::ParserError
        false
      end

      # The namespace the root `definitions` element is in.
      #
      # Only the first tag is looked at, exactly as the modeler's parser stops after it: a
      # prefixed root takes its prefix's `xmlns:` declaration, a bare one takes `xmlns`.
      #
      # @parameter contents [String] the file.
      # @returns [String, nil] the namespace URI.
      def self.root_namespace(contents)
        matched = FIRST_TAG.match(contents.to_s.sub(/\A\s*<\?xml.*?\?>/m, ""))

        if matched.nil? || matched[2].to_s.downcase != "definitions"
          nil
        else
          attributes(matched[3])[matched[1].nil? ? "xmlns" : "xmlns:#{matched[1]}"]
        end
      end

      # @parameter text [String] the attribute list of one tag.
      # @returns [Hash] name => value.
      def self.attributes(text)
        text.to_s.scan(ATTRIBUTE).to_h do |double_name, double, single_name, single|
          [double_name || single_name, double || single]
        end
      end

      # @parameter namespace [String, nil] the root element's namespace.
      # @returns [String, nil] the editor that claims it.
      def self.from_namespace(namespace)
        if namespace.nil?
          nil
        else
          NAMESPACES.find{|_kind, uris| uris.any?{|uri| namespace.start_with?(uri)}}&.first
        end
      end

      # The editor to open an empty file with, for `editnew` and for a file a host created as a
      # placeholder. Nothing can be parsed out of no bytes, so the extension is all there is.
      #
      # @parameter extension [String] the file's extension, without a dot.
      # @returns [String, nil] the editor, or nil for an extension that needs its contents.
      def self.kind_for_extension(extension)
        name = extension.to_s.downcase

        if ["bpmn", "dmn", "form"].include?(name)
          name
        end
      end
    end
  end
end
