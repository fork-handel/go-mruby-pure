# frozen_string_literal: true

# Vendored from ratalada's examples/wopi-client, which generates it from [MS-WOPI] section 3.3.5.1.4.
# Do not edit here: change it there and copy the file across.

require_relative "../types"
require_relative "../definitions"

module Wopi
  module Bodies
    # The response body of CheckUserAccess.
    #
    # The spec names fields in PascalCase; KEYS maps those onto the Ruby
    # attribute names, so a body off the wire is accepted as it arrives and
    # `to_wire` puts the spec's spelling back.
    class CheckUserAccessResponse < Dry::Struct
      KEYS = { "CheckUserAccessResponses" => "check_user_access_responses" }.freeze
      WIRE = KEYS.invert.freeze

      transform_keys { |key| KEYS.fetch(key.to_s, key).to_sym }

      # CheckUserAccessResponses, stated inline by the spec rather than as a shared definition.
      class CheckUserAccessResponses < Dry::Struct
        KEYS = { "Id" => "id", "Provider" => "provider", "Status" => "status", "Message" => "message", "UserCanRead" => "user_can_read", "UserCanReview" => "user_can_review", "UserCanWrite" => "user_can_write" }.freeze

        transform_keys { |key| KEYS.fetch(key.to_s, key).to_sym }

        attribute? :id, Types::String.default("")
        attribute? :provider, Types::String.default("")
        attribute? :status, Types::Integer.default(0)
        attribute? :message, Types::String.default("")
        attribute :user_can_read, Types::Bool
        attribute :user_can_review, Types::Bool
        attribute :user_can_write, Types::Bool
      end

      attribute? :check_user_access_responses, Types::Array.of(CheckUserAccessResponses).default([].freeze)

      # @returns [Hash] the body as the protocol spells it.
      def to_wire
        to_h.each_with_object({}) { |(key, value), carry| carry[WIRE.fetch(key.to_s, key.to_s)] = value }
      end
    end
  end
end
