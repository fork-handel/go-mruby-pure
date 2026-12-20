# frozen_string_literal: true

module Models
  module Matrix
    class RoomKeyBundle < ActiveRecord::Base
      self.table_name = "matrix_room_key_bundles"

      PENDING  = "pending"
      RECEIVED = "received"
      IMPORTED = "imported"
      STATES   = [PENDING, RECEIVED, IMPORTED].freeze

      validates :room_id, presence: true
      validates :sender_user_id, uniqueness: {scope: :room_id}
      validates :state, inclusion: {in: STATES}

      scope :pending, ->{where(state: PENDING)}
      scope :received, ->{where(state: RECEIVED)}

      scope :importable, ->{where(state: RECEIVED).where.not(bundle: nil)}

      def imported? = state == IMPORTED

      def imported!
        update!(state: IMPORTED, bundle: nil)
      end
    end
  end
end
