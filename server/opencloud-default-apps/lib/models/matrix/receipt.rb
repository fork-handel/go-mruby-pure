# frozen_string_literal: true

module Models
  module Matrix
    class Receipt < ActiveRecord::Base
      self.table_name = "matrix_receipts"

      TYPES = %w[m.read m.read.private].freeze

      MAIN = "main"

      validates :room_id, :member_id, :event_id, presence: true
      validates :receipt_type, inclusion: {in: TYPES}
      validates :thread_id, uniqueness: {scope: %i[room_id member_id receipt_type]}

      scope :in_room, ->(room_id){where(room_id: room_id)}
      scope :of_member, ->(member_id){where(member_id: member_id)}
      scope :unthreaded, ->{where(thread_id: MAIN)}
      scope :in_thread, ->(root_id){where(thread_id: root_id)}

      scope :on_event, ->(event_id){where(event_id: event_id)}
    end
  end
end
