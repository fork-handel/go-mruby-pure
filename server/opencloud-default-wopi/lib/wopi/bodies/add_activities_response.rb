# frozen_string_literal: true

# Vendored from ratalada's examples/wopi-client, which generates it from [MS-WOPI] section 3.3.5.1.1.
# Do not edit here: change it there and copy the file across.

require_relative "../types"
require_relative "../definitions"

module Wopi
  module Bodies
    # The response body of AddActivities.
    #
    # The spec names fields in PascalCase; KEYS maps those onto the Ruby
    # attribute names, so a body off the wire is accepted as it arrives and
    # `to_wire` puts the spec's spelling back.
    class AddActivitiesResponse < Dry::Struct
      KEYS = { "ActivityResponses" => "activity_responses" }.freeze
      WIRE = KEYS.invert.freeze

      transform_keys { |key| KEYS.fetch(key.to_s, key).to_sym }

      # ActivityResponses, stated inline by the spec rather than as a shared definition.
      class ActivityResponses < Dry::Struct
        KEYS = { "Id" => "id", "Status" => "status", "Message" => "message" }.freeze

        transform_keys { |key| KEYS.fetch(key.to_s, key).to_sym }

        attribute? :id, Types::String.default("")
        attribute? :status, Types::Integer.default(3)
        attribute? :message, Types::String.default("")
      end

      attribute? :activity_responses, Types::Array.of(ActivityResponses).default([].freeze)

      # @returns [Hash] the body as the protocol spells it.
      def to_wire
        to_h.each_with_object({}) { |(key, value), carry| carry[WIRE.fetch(key.to_s, key.to_s)] = value }
      end
    end
  end
end
