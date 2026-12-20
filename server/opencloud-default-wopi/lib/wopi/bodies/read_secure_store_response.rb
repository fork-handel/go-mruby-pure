# frozen_string_literal: true

# Vendored from ratalada's examples/wopi-client, which generates it from [MS-WOPI] section 3.3.5.1.17.
# Do not edit here: change it there and copy the file across.

require_relative "../types"
require_relative "../definitions"

module Wopi
  module Bodies
    # The response body of ReadSecureStore.
    #
    # The spec names fields in PascalCase; KEYS maps those onto the Ruby
    # attribute names, so a body off the wire is accepted as it arrives and
    # `to_wire` puts the spec's spelling back.
    class ReadSecureStoreResponse < Dry::Struct
      KEYS = { "UserName" => "user_name", "Password" => "password", "IsWindowsCredentials" => "is_windows_credentials", "IsGroup" => "is_group" }.freeze
      WIRE = KEYS.invert.freeze

      transform_keys { |key| KEYS.fetch(key.to_s, key).to_sym }

      attribute :user_name, Types::String
      attribute :password, Types::String
      attribute? :is_windows_credentials, Types::Bool.default(false)
      attribute? :is_group, Types::Bool.default(false)

      # @returns [Hash] the body as the protocol spells it.
      def to_wire
        to_h.each_with_object({}) { |(key, value), carry| carry[WIRE.fetch(key.to_s, key.to_s)] = value }
      end
    end
  end
end
