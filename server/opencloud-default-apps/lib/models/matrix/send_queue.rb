# frozen_string_literal: true

module Models
  module Matrix
    class SendQueue < ActiveRecord::Base
      self.table_name = "matrix_send_queue"

      PRIORITY_BULK      = -10
      PRIORITY_DEFAULT   = 0
      PRIORITY_IMMEDIATE = 10

      validates :room_id, :event_type, presence: true
      validates :transaction_id, presence: true, uniqueness: {scope: :room_id}

      scope :in_room, ->(room_id){where(room_id: room_id)}

      scope :sendable, ->{where(wedge_reason: nil).order(priority: :desc).order(:enqueued_at)}

      scope :wedged, ->{where.not(wedge_reason: nil)}

      def wedged? = !wedge_reason.nil?

      def wedge!(reason)
        update!(wedge_reason: reason)
      end

      def unwedge!
        update!(wedge_reason: nil)
      end

      def dependents
        SendQueueDependent.where(parent_transaction_id: transaction_id)
      end
    end
  end
end
