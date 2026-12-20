# frozen_string_literal: true

module Models
  module Matrix
    class SendQueueDependent < ActiveRecord::Base
      self.table_name = "matrix_send_queue_dependents"

      REACT       = "react"
      EDIT        = "edit"
      REDACT      = "redact"
      UPLOAD_FILE = "upload_file"
      KINDS       = [REACT, EDIT, REDACT, UPLOAD_FILE].freeze

      validates :room_id, :parent_transaction_id, presence: true
      validates :own_transaction_id, presence: true, uniqueness: true
      validates :kind, inclusion: {in: KINDS}

      scope :of_parent, ->(transaction_id){where(parent_transaction_id: transaction_id)}

      scope :resolved, ->{where.not(parent_key: nil)}
      scope :pending, ->{where(parent_key: nil)}

      def resolved? = !parent_key.nil?

      def resolve!(parent_key)
        update!(parent_key: parent_key)
      end

      def parent
        SendQueue.find_by(
          room_id:        room_id,
          transaction_id: parent_transaction_id
        )
      end
    end
  end
end
