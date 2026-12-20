# frozen_string_literal: true

module Models
  module Matrix
    class RoomCryptoSettings < ActiveRecord::Base
      self.table_name = "matrix_room_crypto_settings"

      validates :room_id, presence: true, uniqueness: true

      def self.for(room_id:)
        find_or_initialize_by(room_id: room_id)
      end

      def rotation
        {
          period_ms:       session_rotation_period_ms,
          period_messages: session_rotation_period_messages
        }.compact
      end
    end
  end
end
