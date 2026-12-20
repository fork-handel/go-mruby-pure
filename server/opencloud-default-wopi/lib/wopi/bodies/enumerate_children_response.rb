# frozen_string_literal: true

# Vendored from ratalada's examples/wopi-client, which generates it from [MS-WOPI] section 3.3.5.4.1.
# Do not edit here: change it there and copy the file across.

require_relative "../types"
require_relative "../definitions"

module Wopi
  module Bodies
    # The response body of EnumerateChildren.
    #
    # The spec names fields in PascalCase; KEYS maps those onto the Ruby
    # attribute names, so a body off the wire is accepted as it arrives and
    # `to_wire` puts the spec's spelling back.
    class EnumerateChildrenResponse < Dry::Struct
      KEYS = { "Children" => "children" }.freeze
      WIRE = KEYS.invert.freeze

      transform_keys { |key| KEYS.fetch(key.to_s, key).to_sym }

      # Children, stated inline by the spec rather than as a shared definition.
      class Children < Dry::Struct
        KEYS = {  }.freeze

        transform_keys { |key| KEYS.fetch(key.to_s, key).to_sym }


      end

      attribute? :children, Types::Array.of(Children).default([].freeze)

      # @returns [Hash] the body as the protocol spells it.
      def to_wire
        to_h.each_with_object({}) { |(key, value), carry| carry[WIRE.fetch(key.to_s, key.to_s)] = value }
      end
    end
  end
end
