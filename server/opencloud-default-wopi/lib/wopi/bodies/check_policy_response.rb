# frozen_string_literal: true

# Vendored from ratalada's examples/wopi-client, which generates it from [MS-WOPI] section 3.3.5.1.3.
# Do not edit here: change it there and copy the file across.

require_relative "../types"
require_relative "../definitions"

module Wopi
  module Bodies
    # The response body of CheckPolicy.
    #
    # The spec names fields in PascalCase; KEYS maps those onto the Ruby
    # attribute names, so a body off the wire is accepted as it arrives and
    # `to_wire` puts the spec's spelling back.
    class CheckPolicyResponse < Dry::Struct
      KEYS = { "Warn" => "warn", "Block" => "block", "BlockedWords" => "blocked_words" }.freeze
      WIRE = KEYS.invert.freeze

      transform_keys { |key| KEYS.fetch(key.to_s, key).to_sym }

      attribute? :warn, Types::Bool.default(false)
      attribute? :block, Types::Bool.default(false)
      attribute? :blocked_words, Types::Array.of(Types::String).optional.default(nil)

      # @returns [Hash] the body as the protocol spells it.
      def to_wire
        to_h.each_with_object({}) { |(key, value), carry| carry[WIRE.fetch(key.to_s, key.to_s)] = value }
      end
    end
  end
end
