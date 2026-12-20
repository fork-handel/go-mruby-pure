# frozen_string_literal: true

# Vendored from ratalada's examples/wopi-client, which generates it from [MS-WOPI] section 3.3.5.1.15.
# Do not edit here: change it there and copy the file across.

require_relative "../types"
require_relative "../definitions"

module Wopi
  module Bodies
    # The response body of PutRelativeFile.
    #
    # The spec names fields in PascalCase; KEYS maps those onto the Ruby
    # attribute names, so a body off the wire is accepted as it arrives and
    # `to_wire` puts the spec's spelling back.
    class PutRelativeFileResponse < Dry::Struct
      KEYS = { "Name" => "name", "Url" => "url", "HostViewUrl" => "host_view_url", "HostEditNewUrl" => "host_edit_new_url", "HostEditUrl" => "host_edit_url" }.freeze
      WIRE = KEYS.invert.freeze

      transform_keys { |key| KEYS.fetch(key.to_s, key).to_sym }

      attribute :name, Types::String
      attribute :url, Types::String
      attribute :host_view_url, Types::String
      attribute? :host_edit_new_url, Types::String.default("")
      attribute :host_edit_url, Types::String

      # @returns [Hash] the body as the protocol spells it.
      def to_wire
        to_h.each_with_object({}) { |(key, value), carry| carry[WIRE.fetch(key.to_s, key.to_s)] = value }
      end
    end
  end
end
