# frozen_string_literal: true

# Vendored from ratalada's examples/wopi-client, which generates it from [MS-WOPI] section 3.1.5.1.1.2.3.3.
# Do not edit here: change it there and copy the file across.

require_relative "../uri_parameters"

module Wopi
  module Discovery
    # Builds an action URL out of an action's urlsrc.
    #
    # Section 3.1.5.1.1.2.3.3: a urlsrc carries optional parameters spelled
    # `<name=PLACEHOLDER_VALUE&>`. Whoever uses it must either replace a
    # placeholder it understands — keeping the name, dropping the angle
    # brackets, preserving a trailing `&` — or remove the parameter entirely.
    # Anything left behind is a malformed URL, so the default is removal.
    module Url
      # `<ui=UI_LLCC&>` — name, placeholder, and whether an `&` follows.
      PLACEHOLDER = /<(?<name>[a-zA-Z_]+)=(?<value>[A-Z_]+)(?<amp>&)?>/

      # @parameter urlsrc [String] an action's urlsrc from discovery.
      # @parameter wopi_src [String] the WOPISrc to open, unencoded.
      # @parameter values [Hash] placeholder name => replacement, e.g.
      #   `{ "UI_LLCC" => "en-GB" }`. Anything absent is removed.
      # @returns [String] a URL a browser can be navigated to.
      def self.build(urlsrc, wopi_src:, **values)
        resolved = resolve(urlsrc, values.transform_keys(&:to_s))
        separator = resolved.include?("?") ? "&" : "?"

        "#{resolved}#{separator}WOPISrc=#{encode(wopi_src)}"
      end

      # @parameter urlsrc [String] an action's urlsrc.
      # @parameter values [Hash] placeholder name => replacement.
      # @returns [String] the urlsrc with its placeholders settled.
      def self.resolve(urlsrc, values)
        substituted = urlsrc.gsub(PLACEHOLDER) do
          match = Regexp.last_match
          replacement = values[match[:value]]

          replacement.nil? ? "" : "#{match[:name]}=#{encode(replacement.to_s)}#{match[:amp]}"
        end

        # Removing parameters can leave a dangling separator behind.
        substituted.sub(/[?&]+\z/, "").sub(/\?&+/, "?").gsub(/&&+/, "&")
      end

      # @parameter text [String] a value to put in a query string.
      # @returns [String] it, percent-encoded.
      def self.encode(text)
        text.gsub(/[^A-Za-z0-9\-_.~]/) { |character| character.bytes.map { |byte| format("%%%02X", byte) }.join }
      end
    end
  end
end
