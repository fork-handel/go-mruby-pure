# frozen_string_literal: true

# Vendored from ratalada's examples/wopi-client, which generates it from [MS-WOPI] section 3.3.5.1.13.
# Do not edit here: change it there and copy the file across.

require_relative "../types"
require_relative "../definitions"

module Wopi
  module Bodies
    # The request body of GrantUserAccess.
    #
    # The spec names fields in PascalCase; KEYS maps those onto the Ruby
    # attribute names, so a body off the wire is accepted as it arrives and
    # `to_wire` puts the spec's spelling back.
    class GrantUserAccessRequest < Dry::Struct
      KEYS = { "Users" => "users", "GrantReadAccess" => "grant_read_access", "GrantReviewAccess" => "grant_review_access", "GrantWriteAccess" => "grant_write_access", "Scenario" => "scenario" }.freeze
      WIRE = KEYS.invert.freeze

      transform_keys { |key| KEYS.fetch(key.to_s, key).to_sym }

      attribute? :users, Types::Array.of(Person).default([].freeze)
      attribute? :grant_read_access, Types::Bool.default(false)
      attribute? :grant_review_access, Types::Bool.default(false)
      attribute? :grant_write_access, Types::Bool.default(false)
      attribute? :scenario, Types::String.default("")

      # @returns [Hash] the body as the protocol spells it.
      def to_wire
        to_h.each_with_object({}) { |(key, value), carry| carry[WIRE.fetch(key.to_s, key.to_s)] = value }
      end
    end
  end
end
